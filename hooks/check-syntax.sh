#!/usr/bin/env bash
# Runs after Write/Edit. Syntax-checks edited .js files so broken code is caught immediately.
file=$(node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{const j=JSON.parse(s);console.log((j.tool_input&&j.tool_input.file_path)||"")}catch(e){console.log("")}})')
case "$file" in
  *.js)
    if ! node --check "$file" 2>&1; then
      echo "Syntax error in $file" >&2
      exit 2
    fi
    ;;
esac
exit 0
