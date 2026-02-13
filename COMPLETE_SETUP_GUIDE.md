# Complete Setup Guide: Chrome Extension for Google Apps Script Table Formatter

This guide documents the complete process we went through to create a Chrome extension that can directly execute Google Apps Script table formatters in Google Docs, including all the troubleshooting steps and lessons learned.

## 🎯 **What This Extension Does**

- **Direct execution**: Formats tables in Google Docs in 2-3 seconds (vs 30-60 seconds manually)
- **Professional formatting**: Black headers, white text, optimized column widths, proper alignment
- **Smart detection**: Automatically centers numeric columns, left-aligns text columns
- **Multiple access methods**: Keyboard shortcut, visual button, popup, right-click menu
- **OAuth integration**: Secure authentication with Google APIs

## 📋 **Prerequisites**

- Google Chrome browser
- Google account with access to:
  - Google Apps Script (script.google.com)
  - Google Cloud Console (console.cloud.google.com)
  - Google Docs
- Corporate Google Workspace accounts work (tested with DoorDash domain)

## 🚀 **Complete Setup Process**

### **Phase 1: Unzip the Chrome Extension**

1. **It should have a directory structure as follows:**
   ```
   chrome-extension/
   ├── manifest.json
   ├── enhanced-popup.html
   ├── enhanced-popup.js
   ├── background.js
   ├── content.js
   ├── styles.css
   ├── INSTALLATION.md
   └── README.md
   ```

2. **Load extension in Chrome:**
   - Open `chrome://extensions/`
   - Enable "Developer mode"
   - Click "Load unpacked"
   - Select your `chrome-extension` folder
   - **IMPORTANT**: Note the Extension ID (like `abcdefghijklmnopqrstuvwxyz123456`)

### **Phase 2: Google Cloud Console Setup**

3. **Create Google Cloud Project:**
   - Go to console.cloud.google.com
   - Create new project or select existing one
   - Note the **Project Number** (numeric ID, not project name)

4. **Enable Required APIs:**
   - Go to "APIs & Services" → "Library"
   - Enable these APIs:
     - Google Apps Script API
     - Google Docs API
     - Google Drive API (if needed)

5. **Configure OAuth Consent Screen:**
   - Go to "APIs & Services" → "OAuth consent screen"
   - Go to Clients
   - Create Client
   - Application type: "Chrome extension"
   - Fill required fields:
     - App name: "Table Formatter Extension"
      - **Item ID**: Enter your Chrome Extension ID from step 2     
      - **CRITICAL**: This must be the exact Extension ID, not a placeholder. If you need to remove the extension and reload then this ID could change. If it changes then you need to go back to edit the client and paste in the new ID.
   - Add scopes in Data Access menu on the left:
     - `https://www.googleapis.com/auth/script.projects`
     - `https://www.googleapis.com/auth/documents`
   - **Copy the generated Client ID** (looks like `123456789-abc...xyz.apps.googleusercontent.com`)

6. **Update manifest.json with your OAuth Client ID:**
   - Edit `chrome-extension/manifest.json`
   - Find the `"oauth2"` section and replace the `"client_id"` value with your Client ID from step 5
   - Go to `chrome://extensions/` and click the refresh icon on your extension to reload it
   - **Note**: The `oauth2.client_id` in `manifest.json` is the only place the Client ID is used — `chrome.identity.getAuthToken()` reads it from there automatically

### **Phase 3: Apps Script Project Setup**

7. **Create Apps Script Project:**
   - Go to script.google.com
   - Click "New Project"
   - Replace default code with the enhanced `chrome_extension.gs` code in the folder
   - Save project with meaningful name: "Table Formatter API"

8. **Link to Google Cloud Project:**
   - In Apps Script, click gear icon (Project Settings)
   - Scroll to "Google Cloud Platform (GCP) Project"
   - Enter your **Project Number** from step 3
   - Click "Set Project"

9. **Enable Apps Script API (User Settings):**
   - Go to script.google.com/home/usersettings
   - Turn ON "Google Apps Script API"
   - **This step is crucial** - many 403 errors come from this being disabled

### **Phase 4: Deployment Process**

10. **Deploy the Apps Script:**
    - Go back to your Google App Scripts project that you created in step 7
    - Click "Deploy" → "New deployment"
    - Click the gear icon next to "Select type" and choose **"API Executable"** (not "Web app")
    - Description: "Table Formatter v1"
    - Who has access: "Anyone" (or "Anyone at [Your Domain]" for corporate)
    - Click "Deploy"
    - **CRITICAL**: The deployment type must be "API Executable" for the Chrome extension's Execution API to work. A "Web app" deployment will result in a 404 "Requested entity was not found" error.

11. **Configure Extension with Script Project ID:**
    - In your Apps Script project, click the gear icon (Project Settings)
    - Under **"IDs"**, copy the **Script ID**
    - Edit `chrome-extension/enhanced-popup.js`
    - Find: `MANUAL_SCRIPT_PROJECT_ID:` in the CONFIG object
    - Replace the value with your Script ID
    - Also update the same value in `chrome-extension/background.js` (search for `MANUAL_SCRIPT_PROJECT_ID`)
    - Reload extension in Chrome
    - **Note**: The Script ID (not the Deployment ID) is what the extension uses to call the Apps Script Execution API

### **Phase 5: Testing and Troubleshooting**

12. **Test the Extension:**
    - Open a Google Doc with tables
    - Try the extension via:
      - Keyboard shortcut: Ctrl+Shift+T (Cmd+Shift+T on Mac)
      - Visual indicator: 📊 button that appears
      - Extension popup: Click extension icon
      - Right-click menu: "Format Tables"

## 🔧 **Common Issues and Solutions**

### **Authentication Errors**

**Error**: `"Cannot read properties of undefined (reading 'getAuthToken')"`
- **Solution**: Add `"identity"` permission to `manifest.json`

**Error**: `"User has not enabled the Apps Script API" (403 PERMISSION_DENIED)`
- **Solution**: Go to script.google.com/home/usersettings and enable Apps Script API

### **Deployment Errors**

**Error**: `"Requested entity was not found" (404)` from Execution API
- **Cause**: Either the Apps Script project is not deployed as "API Executable", or it is not linked to the same GCP project as your OAuth credentials
- **Solution**: 
  1. Ensure the deployment type is **"API Executable"** (not "Web app") — go to Deploy → Manage deployments to check
  2. Verify the script is linked to the correct GCP project (Project Settings → GCP Project)
  3. Verify the Script ID in `enhanced-popup.js` and `background.js` matches your project

**Error**: `"bad client id"` during OAuth authorization
- **Cause**: The OAuth Client ID in `manifest.json` is invalid, was created with the wrong application type, or the Extension ID doesn't match
- **Solution**: Ensure the OAuth credential in Google Cloud Console is type "Chrome extension" with the correct Extension ID, and the Client ID in `manifest.json` matches

**Error**: `"Project contents must include a manifest file named appsscript"`
- **Solution**: Apps Script automatically creates this - ensure project is properly saved

### **Extension Loading Errors**

**Error**: `"Service worker registration failed. Status code: 15"`
- **Solution**: Add missing permissions to manifest.json:
  ```json
  "permissions": [
    "activeTab",
    "contextMenus",
    "notifications",
    "identity"
  ]
  ```

**Error**: CSP violations (Content Security Policy)
- **Solution**: Remove all inline JavaScript from HTML files, use external event listeners

### **OAuth Configuration Issues**

**Error**: OAuth consent screen errors
- **Solution**: Ensure all required fields are filled and correct scopes are added

**Error**: "Item ID" confusion in OAuth setup
- **Solution**: "Item ID" = Chrome Extension ID (get from chrome://extensions/)

## 🔄 **Updating the Extension**

### **Code Updates (Extension)**
1. Modify extension files
2. Go to `chrome://extensions/`
3. Click refresh icon on your extension

### **Code Updates (Apps Script)**
1. Update code in Apps Script editor
2. **Don't create new deployment**
3. Go to "Deploy" → "Manage deployments"
4. Click edit (pencil icon) on existing deployment
5. Change version to "New version"
6. Add description of changes
7. Click "Deploy"
8. **Deployment ID stays the same**

## 📊 **Features Included**

### **Table Formatting**
- **Headers**: Black background, white text, bold, centered, 10pt font
- **Body text**: 10pt font with smart alignment
- **Numeric columns**: Auto-detected and center-aligned
- **Text columns**: Left-aligned for readability
- **Column widths**: Content-based optimization with proportional sizing
- **Margins**: Optimized to 31 points (~0.43") for maximum table width

### **Access Methods**
- **Keyboard**: Ctrl+Shift+T (Cmd+Shift+T on Mac)
- **Visual indicator**: 📊 button appears in Google Docs
- **Extension popup**: Click extension icon in toolbar
- **Context menu**: Right-click → "Format Tables"

### **Smart Detection**
- **Numeric column detection**: 60% threshold with advanced regex patterns
- **Currency support**: Handles $, commas, percentages
- **Error handling**: Continues processing if individual tables fail
- **Robust table discovery**: Uses element search for reliable detection

## 🎯 **Performance Comparison**

| Method | Time | Steps |
|--------|------|-------|
| **Manual Process** | 30-60 seconds | Copy script → Open Apps Script → Paste → Run → Switch back |
| **Chrome Extension** | 2-3 seconds | Single click or keyboard shortcut |

## 🔐 **Security Notes**

- **OAuth 2.0**: Secure authentication flow
- **Scoped permissions**: Only requests necessary document access
- **Corporate compatible**: Works with Google Workspace domains
- **Token management**: Chrome handles token refresh automatically

## 📁 **File Structure Reference**

```
project/
├── chrome-extension/
│   ├── manifest.json                 # Extension configuration
│   ├── enhanced-popup.html          # Extension popup interface
│   ├── enhanced-popup.js            # OAuth logic and API calls
│   ├── background.js                # Service worker (context menus)
│   ├── content.js                   # Google Docs integration
│   ├── styles.css                   # Extension styling
│   ├── INSTALLATION.md              # Setup instructions
│   └── README.md                    # Project documentation
├── chrome_extension.gs              # Apps Script code (deploy this)
├── format_table_headers.gs          # Original standalone script
└── COMPLETE_SETUP_GUIDE.md         # This document
```

## 🚨 **Critical Success Factors**

1. **Use the Script ID** (from Apps Script Project Settings) in `enhanced-popup.js` and `background.js`
2. **Deploy as "API Executable"** (not "Web app") — required for the Execution API
3. **Link Apps Script to your GCP project** — the script must be linked to the same GCP project as your OAuth credentials
4. **Enable Apps Script API** in user settings (script.google.com/home/usersettings)
5. **Set the OAuth Client ID in `manifest.json`** — this is the only place `chrome.identity.getAuthToken()` reads it from
6. **Proper Extension ID** in OAuth credentials (must match the loaded extension)
7. **All required permissions** in manifest.json
8. **Update deployments, don't create new ones** to preserve IDs

## 🎉 **Success Indicators**

When everything is working correctly:
- Extension loads without console errors
- OAuth authorization completes successfully
- Tables format in 2-3 seconds
- Headers are black with white text
- Numeric columns are center-aligned
- Column widths are optimized for content
- Multiple access methods all work

## 📞 **Support Resources**

- **Apps Script Documentation**: developers.google.com/apps-script
- **Chrome Extensions**: developer.chrome.com/docs/extensions
- **Google Cloud Console**: console.cloud.google.com
- **OAuth 2.0 Setup**: developers.google.com/identity/protocols/oauth2

---

**Total Setup Time**: ~30 minutes for first-time setup, ~5 minutes for subsequent deployments

**Maintenance**: Minimal - only update when adding new features or fixing issues

This guide represents the complete knowledge gained through building, debugging, and deploying a production-ready Chrome extension with Google Apps Script integration. 🚀 