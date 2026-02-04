#!/bin/bash
# Patch oh-my-claudecode to add SystemVerilog LSP support

OMC_PATH="$HOME/.claude/plugins/marketplaces/omc"
PATCH_FILE="$(dirname "$0")/../patches/omc-systemverilog.patch"

if [ ! -d "$OMC_PATH" ]; then
  echo "Error: oh-my-claudecode not found at $OMC_PATH"
  exit 1
fi

echo "Patching oh-my-claudecode for SystemVerilog support..."

cd "$OMC_PATH"

# Check if already patched
if grep -q "systemverilog" src/tools/lsp/servers.ts; then
  echo "Already patched. Skipping."
  exit 0
fi

# Apply patch
patch -p1 < "$PATCH_FILE"

if [ $? -eq 0 ]; then
  echo "Patch applied successfully."
  echo "Rebuilding oh-my-claudecode..."
  npm run build
  echo "Done! SystemVerilog LSP support added."
else
  echo "Patch failed. Please apply manually."
  exit 1
fi
