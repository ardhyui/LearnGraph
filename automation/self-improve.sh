#!/usr/bin/env bash
# LearnGraph self-improvement loop.
# Menjalankan `opencode run` satu tugas per sesi; jeda otomatis saat kuota
# per-5-jam habis, lalu lanjut sendiri. Lihat automation/README.md.
set -uo pipefail

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_DIR" || exit 1
# systemd/tmux bisa mewarisi PATH minimal; pastikan shim mise (opencode, node, gh) tersedia.
export PATH="$HOME/.local/share/mise/shims:$HOME/.local/bin:/usr/local/bin:/usr/bin:/bin:$PATH"

PRIMARY_MODEL="${LEARNGRAPH_MODEL:-zai-coding-plan/glm-5.3}"              # model utama (coding plan GLM)
FALLBACK_MODEL="${LEARNGRAPH_FALLBACK_MODEL:-opencode-go/deepseek-v4.1-flash}"  # otomatis dipakai saat kuota GLM habis
FALLBACK_MODEL_2="${LEARNGRAPH_FALLBACK_MODEL_2:-opencode-go/beam-contributor}"  # jaring pengaman GRATIS (terakhir sebelum tidur)
# Rantai model yang dicoba berurutan (model kosong dilewati).
MODELS=()
[ -n "$PRIMARY_MODEL" ] && MODELS+=("$PRIMARY_MODEL")
[ -n "$FALLBACK_MODEL" ] && MODELS+=("$FALLBACK_MODEL")
[ -n "$FALLBACK_MODEL_2" ] && MODELS+=("$FALLBACK_MODEL_2")
current_idx=0
current_model="${MODELS[0]}"
AGENT="${LEARNGRAPH_AGENT:-}"            # kosong = agent default
STATE="automation/state.md"
LOG_DIR="automation/log"
WORKTREE_DIR="${HOME}/.local/share/opencode/worktree"   # lokasi worktree sesi opencode
RATE_SLEEP="${LEARNGRAPH_SLEEP_LIMIT:-900}"   # 15 menit: tunggu reset kuota
TASK_SLEEP="${LEARNGRAPH_SLEEP_TASK:-300}"    # jeda antar tugas sukses (CI LearnGraph ±25 menit)
FAIL_SLEEP="${LEARNGRAPH_SLEEP_FAIL:-300}"    # jeda antar kegagalan
MAX_FAILS="${LEARNGRAPH_MAX_FAIL:-6}"         # stop setelah N kegagalan beruntun
# Jeda aman setelah waktu reset yang dilaporkan provider sebelum mencoba model utama lagi.
RESET_GRACE="${LEARNGRAPH_RESET_GRACE:-60}"
RATE_LIMIT_RE='"type":"provider\.quota"|"status":429|429 Too Many Requests|Insufficient balance|rate limit exceeded'
OPENCODE_BIN="${LEARNGRAPH_OPENCODE_BIN:-opencode}"
STALL_SECS="${LEARNGRAPH_STALL_SECS:-1500}"   # 25 menit tanpa output = macet
POLL_SECS="${LEARNGRAPH_POLL_SECS:-60}"
# LEARNGRAPH_DRY_RUN=1 (sukses) | limit (kuota utama) | limit2 (kuota fallback pertama) | limit3 (kuota fallback terakhir) | limitreset (kuota utama + waktu reset dekat) | error (gagal)
DRY_RUN="${LEARNGRAPH_DRY_RUN:-0}"

mkdir -p "$LOG_DIR"
LOCK="/tmp/learngraph-self-improve.lock"
exec 9>"$LOCK"
flock -n 9 || { echo "Loop LearnGraph lain sudah berjalan; keluar."; exit 0; }

log() { echo "[$(date -Is)] $*"; }

# Epoch kapan model utama boleh dicoba lagi (0 = tidak menunggu). Diisi saat
# kuota model utama habis; sesi berikutnya kembali ke model utama begitu waktu
# ini lewat, alih-alih menetap di fallback sampai fallback ikut kehabisan kuota.
primary_retry_at=0

# Ambil waktu reset dari pesan provider pada log ("... reset at 2026-11-13
# 16:34:58"), tafsirkan sebagai waktu lokal. Kosong bila tidak ada / tidak masuk
# akal (>12 jam ke depan) — pemanggil lalu memakai jeda percobaan pendek.
parse_primary_reset() {
  local hint epoch now
  hint=$(grep -oiE 'reset (at|on) [0-9]{4}-[0-9]{2}-[0-9]{2}[ T][0-9]{2}:[0-9]{2}(:[0-9]{2})?' "$1" 2>/dev/null |
    tail -1 | sed -E 's/^reset (at|on) //I')
  [ -n "$hint" ] || return 1
  epoch=$(date -d "$hint" +%s 2>/dev/null) || return 1
  now=$(date +%s)
  [ "$epoch" -gt "$now" ] || return 1
  [ "$epoch" -le "$((now + 43200))" ] || return 1
  printf '%s\n' "$epoch"
}

command -v opencode >/dev/null 2>&1 || {
  log "FATAL: opencode tidak ditemukan di PATH"
  exit 1
}
command -v gh >/dev/null 2>&1 || log "PERINGATAN: gh tidak ditemukan; langkah PR otomatis akan gagal"

cleanup_worktrees() {
  # Hapus hanya worktree sesi opencode yang benar-benar tidak aktif (>3 jam) DAN bersih.
  # Worktree kotor sengaja dibiarkan agar hasil yang belum di-commit bisa diperiksa.
  git worktree list --porcelain 2>/dev/null | awk '/^worktree /{print $2}' |
    while IFS= read -r wt; do
      case "$wt" in
        "$WORKTREE_DIR"/*)
          if [ -n "$(find "$wt" -maxdepth 0 -mmin +180 2>/dev/null)" ]; then
            if [ -z "$(git -C "$wt" status --porcelain 2>/dev/null)" ]; then
              git worktree remove "$wt" 2>/dev/null && log "bersihkan worktree lama: $wt"
            else
              log "worktree lama kotor, dibiarkan untuk diperiksa: $wt"
            fi
          fi
          ;;
      esac
    done
  git worktree prune 2>/dev/null || true
  find "$LOG_DIR" -name 'run-*.log' -mtime +30 -delete 2>/dev/null || true
}

log "mulai loop self-improve di $REPO_DIR (rantai model: ${MODELS[*]}, dry-run=$DRY_RUN)"

fails=0
run_no=0
while true; do
  run_no=$((run_no + 1))
  stamp="$(date +%Y%m%d-%H%M%S)"
  logfile="$LOG_DIR/run-$stamp.log"

  git fetch origin main >/dev/null 2>&1 || log "warning: git fetch gagal"
  # Segarkan checkout utama bila bersih, supaya worktree sesi baru selalu dekat origin/main.
  if [ -z "$(git status --porcelain)" ]; then
    git merge --ff-only origin/main >/dev/null 2>&1 || log "warning: fast-forward main gagal"
  fi

  # Kembali ke model utama begitu perkiraan waktu reset kuotanya lewat,
  # walaupun model saat ini bukan model utama (tanpa ini loop menetap di
  # fallback sampai fallback ikut kehabisan kuota).
  if [ "$current_idx" -ne 0 ] && [ "$primary_retry_at" -gt 0 ] && [ "$(date +%s)" -ge "$primary_retry_at" ]; then
    current_model="${MODELS[0]}"
    current_idx=0
    primary_retry_at=0
    log "perkiraan kuota ${MODELS[0]} sudah pulih — kembali ke model utama"
  fi

  # Simulasi kuota: pilih tier awal yang diuji (hanya putaran pertama).
  if [ "$run_no" -eq 1 ]; then
    [ "$DRY_RUN" = "limit2" ] && [ "${#MODELS[@]}" -ge 2 ] && { current_idx=1; current_model="${MODELS[1]}"; }
    [ "$DRY_RUN" = "limit3" ] && [ "${#MODELS[@]}" -ge 3 ] && { current_idx=$(( ${#MODELS[@]} - 1 )); current_model="${MODELS[$current_idx]}"; }
  fi
  # Mode uji transisi: tanpa grace agar putaran berikutnya langsung melihat waktunya lewat.
  [ "$DRY_RUN" = "limitreset" ] && RESET_GRACE=0

  args=("$OPENCODE_BIN" run --auto --archived --worktree --format json --title "self-improve #$run_no" --file "$REPO_DIR/automation/TASK_PROMPT.md")
  [ -n "$current_model" ] && args+=(--model "$current_model")
  [ -n "$AGENT" ] && args+=(--agent "$AGENT")
  args+=("Jalankan satu siklus perbaikan mandiri LearnGraph sesuai automation/TASK_PROMPT.md (terlampir): selesaikan 'Tugas berikutnya' di automation/state.md sampai merge PR, lalu perbarui automation/state.md untuk siklus berikutnya, lalu berhenti.")

  log "run #$run_no → $logfile"
  if [ "$DRY_RUN" != "0" ]; then
    log "DRY-RUN($DRY_RUN): ${args[*]}"
    case "$DRY_RUN" in
      limit|limit2) printf '%s\n' 'Error: 429 too many requests (simulasi)' >"$logfile" ;;
      limit3)
        if [ "$run_no" -eq 1 ]; then
          printf '%s\n' 'Error: 429 too many requests (simulasi)' >"$logfile"
        else
          printf '%s\n' '{"type":"step_finish"}' >"$logfile"
        fi
        ;;
      limitreset)
        # Putaran 1: kuota utama dengan waktu reset 3 detik lagi; putaran 2: sukses.
        if [ "$run_no" -eq 1 ]; then
          printf 'Error: 429 too many requests. Your limit will reset at %s (simulasi)\n' \
            "$(date -d '+60 seconds' '+%Y-%m-%d %H:%M:%S')" >"$logfile"
        else
          printf '%s\n' '{"type":"step_finish"}' >"$logfile"
        fi
        ;;
      error) printf '%s\n' 'Error: simulasi kegagalan tak dikenal' >"$logfile" ;;
      *) printf '%s\n' '{"type":"step_finish"}' >"$logfile" ;;
    esac
    rc=0
    [ "$DRY_RUN" = "error" ] && rc=1
  else
    if command -v setsid >/dev/null 2>&1; then
      setsid "${args[@]}" >"$logfile" 2>&1 &
    else
      "${args[@]}" >"$logfile" 2>&1 &
    fi
    run_pid=$!
    last_size=0
    stalled=0
    stalled_kill=0
    while kill -0 "$run_pid" 2>/dev/null; do
      sleep "$POLL_SECS"
      kill -0 "$run_pid" 2>/dev/null || break
      size=$(stat -c%s "$logfile" 2>/dev/null || echo 0)
      if [ "$size" -gt "$last_size" ]; then
        last_size=$size
        stalled=0
      else
        stalled=$((stalled + POLL_SECS))
      fi
      if [ "$stalled" -ge "$STALL_SECS" ]; then
        log "run #$run_no macet ${stalled}s tanpa output — hentikan proses dan proses anaknya"
        kill -TERM -- "-$run_pid" 2>/dev/null || kill -TERM "$run_pid" 2>/dev/null
        sleep 10
        kill -KILL -- "-$run_pid" 2>/dev/null || true
        stalled_kill=1
        break
      fi
    done
    wait "$run_pid" 2>/dev/null
    rc=$?
    [ "$stalled_kill" -eq 1 ] && rc=124
  fi

  cleanup_worktrees

  # Sukses dibuktikan event selesai model (rc=0 saja tidak cukup).
  success=0
  [ "$rc" -eq 0 ] && grep -q '"type":"step_finish"' "$logfile" && success=1

  # Limit hanya relevan bila sesi tidak macet dan tidak sukses.
  stalled_kill=0
  if [ "$stalled_kill" -eq 0 ] && [ "$success" -eq 0 ] && grep -qiE "$RATE_LIMIT_RE" "$logfile"; then
    fails=0  # kuota/billing habis bukan kegagalan tugas
    if [ "$current_idx" -lt $(( ${#MODELS[@]} - 1 )) ]; then
      old_model="$current_model"
      current_idx=$((current_idx + 1))
      current_model="${MODELS[$current_idx]}"
      local_reset=$(parse_primary_reset "$logfile" || true)
      if [ -n "$local_reset" ]; then
        new_retry=$((local_reset + RESET_GRACE))
        if [ "$primary_retry_at" -eq 0 ] || [ "$new_retry" -lt "$primary_retry_at" ]; then
          primary_retry_at=$new_retry
        fi
        log "kuota ${old_model} habis — beralih ke ${current_model}; ${MODELS[0]} dicoba lagi setelah $(date -d "@$primary_retry_at" '+%Y-%m-%d %H:%M:%S')"
      else
        # Waktu reset tak terbaca: coba model utama lagi setelah satu jeda kuota.
        if [ "$primary_retry_at" -eq 0 ]; then
          primary_retry_at=$(($(date +%s) + RATE_SLEEP))
        fi
        log "kuota ${old_model} habis — beralih ke ${current_model}; waktu reset tak terbaca, ${MODELS[0]} dicoba lagi setelah $(date -d "@$primary_retry_at" '+%Y-%m-%d %H:%M:%S')"
      fi
      if [ "$DRY_RUN" = "limitreset" ]; then
        # Tunggu singkat agar putaran berikutnya melihat waktunya sudah lewat.
        sleep 65
        continue
      fi
      [ "$DRY_RUN" != "0" ] && exit 0
      continue
    fi
    # Semua model habis kuota: tidur, lalu coba model utama lagi.
    current_idx=0
    current_model="${MODELS[0]}"
    primary_retry_at=0
    log "semua model habis kuota — tidur ${RATE_SLEEP}s, lalu coba ${current_model} lagi"
    if [ "$DRY_RUN" != "0" ]; then
      continue
    fi
    sleep "$RATE_SLEEP"
    continue
  fi

  if [ "$success" -eq 1 ]; then
    fails=0
    log "run #$run_no selesai (rc=0)"
    if ! grep -q '^## Tugas berikutnya' "$STATE" 2>/dev/null; then
      log "PERINGATAN: $STATE tidak memuat '## Tugas berikutnya' — periksa run terakhir"
    fi
    [ "$DRY_RUN" != "0" ] && exit 0
    sleep "$TASK_SLEEP"
    continue
  fi

  fails=$((fails + 1))
  log "run #$run_no gagal (rc=$rc, kegagalan beruntun=$fails). Log: $logfile"
  if [ "$fails" -ge "$MAX_FAILS" ]; then
    log "terlalu banyak kegagalan beruntun — loop berhenti. Periksa $logfile"
    exit 1
  fi
  [ "$DRY_RUN" != "0" ] && exit 0
  sleep "$FAIL_SLEEP"
done
