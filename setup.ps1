# SmartTestGen Installation & Setup Script

Write-Host "=================================" -ForegroundColor Cyan
Write-Host "SmartTestGen Extension Setup" -ForegroundColor Cyan
Write-Host "=================================" -ForegroundColor Cyan
Write-Host ""

# Check Node.js installation
Write-Host "Checking Node.js..." -ForegroundColor Yellow
try {
    $nodeVersion = node --version 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "[OK] Node.js installed: $nodeVersion" -ForegroundColor Green
    } else {
        Write-Host "[ERROR] Node.js not found. Please install Node.js from https://nodejs.org" -ForegroundColor Red
        exit 1
    }
} catch {
    Write-Host "[ERROR] Node.js not found. Please install Node.js from https://nodejs.org" -ForegroundColor Red
    exit 1
}

# Check npm installation
Write-Host "Checking npm..." -ForegroundColor Yellow
try {
    $npmVersion = npm --version 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "[OK] npm installed: $npmVersion" -ForegroundColor Green
    } else {
        Write-Host "[ERROR] npm not found" -ForegroundColor Red
        exit 1
    }
} catch {
    Write-Host "[ERROR] npm not found" -ForegroundColor Red
    exit 1
}

# Install dependencies
Write-Host ""
Write-Host "Installing dependencies..." -ForegroundColor Yellow
npm install

if ($LASTEXITCODE -eq 0) {
    Write-Host "[OK] Dependencies installed successfully" -ForegroundColor Green
} else {
    Write-Host "[ERROR] Failed to install dependencies" -ForegroundColor Red
    exit 1
}

# Compile TypeScript
Write-Host ""
Write-Host "Compiling TypeScript..." -ForegroundColor Yellow
npm run compile

if ($LASTEXITCODE -eq 0) {
    Write-Host "[OK] TypeScript compiled successfully" -ForegroundColor Green
} else {
    Write-Host "[ERROR] TypeScript compilation failed" -ForegroundColor Red
    exit 1
}

# Check if VS Code is installed
Write-Host ""
Write-Host "Checking VS Code..." -ForegroundColor Yellow
try {
    $codeVersion = code --version 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "[OK] VS Code installed" -ForegroundColor Green
    } else {
        Write-Host "[WARNING] VS Code not found in PATH" -ForegroundColor Yellow
        Write-Host "  You can still use the extension by pressing F5 in VS Code" -ForegroundColor Gray
    }
} catch {
    Write-Host "[WARNING] VS Code not found in PATH" -ForegroundColor Yellow
    Write-Host "  You can still use the extension by pressing F5 in VS Code" -ForegroundColor Gray
}

Write-Host ""
Write-Host "=================================" -ForegroundColor Cyan
Write-Host "Setup Complete!" -ForegroundColor Green
Write-Host "=================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "  1. Open this folder in VS Code" -ForegroundColor White
Write-Host "  2. Press F5 to start debugging" -ForegroundColor White
Write-Host "  3. Test the extension in the Extension Development Host window" -ForegroundColor White
Write-Host ""
Write-Host "  OR" -ForegroundColor Yellow
Write-Host ""
Write-Host "  1. Run: npm run package" -ForegroundColor White
Write-Host "  2. Install the .vsix file" -ForegroundColor White
Write-Host ""
Write-Host "Configuration:" -ForegroundColor Yellow
Write-Host "  - Set your OpenAI API key in VS Code settings" -ForegroundColor White
Write-Host "  - Search for 'SmartTestGen' in settings" -ForegroundColor White
Write-Host "  - Add your API key to 'smarttestgen.openaiApiKey'" -ForegroundColor White
Write-Host ""
Write-Host "Documentation:" -ForegroundColor Yellow
Write-Host "  - Quick start: GETTING_STARTED.md" -ForegroundColor White
Write-Host "  - Full docs: README.md" -ForegroundColor White
Write-Host "  - Build info: BUILD.md" -ForegroundColor White
Write-Host ""
Write-Host "Happy Testing!" -ForegroundColor Green
