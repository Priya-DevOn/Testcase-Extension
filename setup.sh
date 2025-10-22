#!/bin/bash

# Colors
CYAN='\033[0;36m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
GRAY='\033[0;90m'
NC='\033[0m' # No Color

echo -e "${CYAN}=================================${NC}"
echo -e "${CYAN}SmartTestGen Extension Setup${NC}"
echo -e "${CYAN}=================================${NC}"
echo ""

# Check Node.js installation
echo -e "${YELLOW}Checking Node.js...${NC}"
if command -v node &> /dev/null; then
    NODE_VERSION=$(node --version)
    echo -e "${GREEN}✓ Node.js installed: $NODE_VERSION${NC}"
else
    echo -e "${RED}✗ Node.js not found. Please install Node.js from https://nodejs.org${NC}"
    exit 1
fi

# Check npm installation
echo -e "${YELLOW}Checking npm...${NC}"
if command -v npm &> /dev/null; then
    NPM_VERSION=$(npm --version)
    echo -e "${GREEN}✓ npm installed: $NPM_VERSION${NC}"
else
    echo -e "${RED}✗ npm not found${NC}"
    exit 1
fi

# Install dependencies
echo ""
echo -e "${YELLOW}Installing dependencies...${NC}"
npm install

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ Dependencies installed successfully${NC}"
else
    echo -e "${RED}✗ Failed to install dependencies${NC}"
    exit 1
fi

# Compile TypeScript
echo ""
echo -e "${YELLOW}Compiling TypeScript...${NC}"
npm run compile

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ TypeScript compiled successfully${NC}"
else
    echo -e "${RED}✗ TypeScript compilation failed${NC}"
    exit 1
fi

# Check if VS Code is installed
echo ""
echo -e "${YELLOW}Checking VS Code...${NC}"
if command -v code &> /dev/null; then
    echo -e "${GREEN}✓ VS Code installed${NC}"
else
    echo -e "${YELLOW}⚠ VS Code not found in PATH${NC}"
    echo -e "${GRAY}  You can still use the extension by pressing F5 in VS Code${NC}"
fi

echo ""
echo -e "${CYAN}=================================${NC}"
echo -e "${GREEN}Setup Complete! 🎉${NC}"
echo -e "${CYAN}=================================${NC}"
echo ""
echo -e "${YELLOW}Next steps:${NC}"
echo -e "${NC}  1. Open this folder in VS Code${NC}"
echo -e "${NC}  2. Press F5 to start debugging${NC}"
echo -e "${NC}  3. Test the extension in the Extension Development Host window${NC}"
echo ""
echo -e "${YELLOW}  OR${NC}"
echo ""
echo -e "${NC}  1. Run: npm run package${NC}"
echo -e "${NC}  2. Install the .vsix file${NC}"
echo ""
echo -e "${YELLOW}Configuration:${NC}"
echo -e "${NC}  - Set your OpenAI API key in VS Code settings${NC}"
echo -e "${NC}  - Search for 'SmartTestGen' in settings${NC}"
echo -e "${NC}  - Add your API key to 'smarttestgen.openaiApiKey'${NC}"
echo ""
echo -e "${YELLOW}Documentation:${NC}"
echo -e "${NC}  - Quick start: GETTING_STARTED.md${NC}"
echo -e "${NC}  - Full docs: README.md${NC}"
echo -e "${NC}  - Build info: BUILD.md${NC}"
echo ""
echo -e "${GREEN}Happy Testing! 🚀${NC}"
