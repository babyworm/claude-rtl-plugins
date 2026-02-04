#!/usr/bin/env bash
# Patch oh-my-claudecode to add SystemVerilog LSP support
# This script adds svls, slang-server, and verible LSP configurations

set -euo pipefail

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Find oh-my-claudecode installation
find_omc() {
    local omc_path=""

    # Check common locations
    if [[ -d "$HOME/.claude/plugins/cache/omc/oh-my-claudecode" ]]; then
        # Find latest version
        omc_path="$(find "$HOME/.claude/plugins/cache/omc/oh-my-claudecode" -type d -name "[0-9]*" | sort -V | tail -1)"
    fi

    if [[ -z "$omc_path" || ! -d "$omc_path" ]]; then
        log_error "oh-my-claudecode installation not found"
        log_info "Expected location: ~/.claude/plugins/cache/omc/oh-my-claudecode/"
        return 1
    fi

    echo "$omc_path"
}

# Backup file
backup_file() {
    local file="$1"
    local backup="${file}.backup-$(date +%Y%m%d-%H%M%S)"

    cp "$file" "$backup"
    log_info "Created backup: $backup"
}

# Add SystemVerilog servers to servers.ts
patch_servers_ts() {
    local omc_path="$1"
    local servers_file="${omc_path}/src/tools/lsp/servers.ts"

    if [[ ! -f "$servers_file" ]]; then
        log_error "servers.ts not found at: $servers_file"
        return 1
    fi

    log_info "Patching: $servers_file"

    # Check if already patched
    if grep -q "systemverilog" "$servers_file"; then
        log_warning "SystemVerilog LSP servers already present in servers.ts"
        return 0
    fi

    # Backup
    backup_file "$servers_file"

    # SystemVerilog server configurations
    local sv_config='  systemverilog_svls: {
    name: '"'"'SystemVerilog Language Server (svls)'"'"',
    command: '"'"'svls'"'"',
    args: [],
    extensions: ['"'"'.sv'"'"', '"'"'.svh'"'"', '"'"'.v'"'"', '"'"'.vh'"'"'],
    installHint: '"'"'cargo install svls'"'"'
  },
  systemverilog_slang: {
    name: '"'"'Slang Server (SystemVerilog)'"'"',
    command: '"'"'slang-server'"'"',
    args: ['"'"'--stdio'"'"'],
    extensions: ['"'"'.sv'"'"', '"'"'.svh'"'"', '"'"'.v'"'"', '"'"'.vh'"'"'],
    installHint: '"'"'Download from https://github.com/suzizecat/slang-server/releases'"'"'
  },
  systemverilog_verible: {
    name: '"'"'Verible Verilog Language Server'"'"',
    command: '"'"'verible-verilog-ls'"'"',
    args: [],
    extensions: ['"'"'.sv'"'"', '"'"'.svh'"'"', '"'"'.v'"'"', '"'"'.vh'"'"'],
    installHint: '"'"'Download from https://github.com/chipsalliance/verible/releases'"'"'
  },'

    # Use sed to insert before closing brace of LSP_SERVERS
    sed -i.tmp "/^export const LSP_SERVERS/,/^};$/ {
        /^};$/ {
            i\\
$sv_config
        }
    }" "$servers_file"

    rm -f "${servers_file}.tmp"

    log_success "Added SystemVerilog LSP servers to servers.ts"
}

# Update language map in getServerForLanguage
patch_language_map() {
    local omc_path="$1"
    local servers_file="${omc_path}/src/tools/lsp/servers.ts"

    log_info "Updating language map for SystemVerilog..."

    # Check if already patched
    if grep -q "'systemverilog'" "$servers_file"; then
        log_warning "SystemVerilog already in language map"
        return 0
    fi

    # Language map additions
    local lang_map="    'systemverilog': 'systemverilog_svls',
    'verilog': 'systemverilog_svls',
    'sv': 'systemverilog_svls',
    'v': 'systemverilog_svls',"

    # Find and patch the langMap
    sed -i.tmp "/const langMap.*{/,/^[ ]*};$/ {
        /^[ ]*};$/ {
            i\\
$lang_map
        }
    }" "$servers_file"

    rm -f "${servers_file}.tmp"

    log_success "Updated language map"
}

# Rebuild oh-my-claudecode
rebuild_omc() {
    local omc_path="$1"

    log_info "Rebuilding oh-my-claudecode..."

    cd "$omc_path"

    if [[ -f "package.json" ]]; then
        if command -v pnpm >/dev/null 2>&1; then
            pnpm build
        elif command -v npm >/dev/null 2>&1; then
            npm run build
        else
            log_error "No package manager found (pnpm or npm required)"
            return 1
        fi

        log_success "oh-my-claudecode rebuilt successfully"
    else
        log_warning "package.json not found, skipping rebuild"
    fi
}

# Main execution
main() {
    echo ""
    echo "=========================================="
    echo "oh-my-claudecode SystemVerilog LSP Patch"
    echo "=========================================="
    echo ""

    # Find oh-my-claudecode
    log_info "Locating oh-my-claudecode installation..."
    local omc_path
    omc_path="$(find_omc)"

    if [[ $? -ne 0 ]]; then
        exit 1
    fi

    log_success "Found oh-my-claudecode at: $omc_path"
    echo ""

    # Patch servers.ts
    patch_servers_ts "$omc_path"
    echo ""

    # Patch language map
    patch_language_map "$omc_path"
    echo ""

    # Rebuild
    if [[ "${SKIP_BUILD:-0}" != "1" ]]; then
        rebuild_omc "$omc_path"
        echo ""
    else
        log_warning "Skipping rebuild (SKIP_BUILD=1)"
        echo ""
    fi

    log_success "Patch complete!"
    echo ""
    log_info "SystemVerilog LSP servers added:"
    echo "  - svls (lightweight Rust-based)"
    echo "  - slang-server (high accuracy)"
    echo "  - verible-verilog-ls (large projects)"
    echo ""
    log_info "Install a language server with:"
    echo "  ./packages/systemverilog-lsp/install-lsp.sh"
    echo ""
    log_info "Restart Claude Code to apply changes"
}

main "$@"
