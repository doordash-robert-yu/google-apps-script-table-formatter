# Chrome Extension Installation Guide

## 📋 Prerequisites

Before installing the Chrome extension, you'll need:
- Google Chrome browser (version 88 or later)
- Access to Google Docs
- Basic familiarity with Chrome extensions
- **For Direct Execution**: Google Cloud Console project (optional but recommended)

## 🚀 Installation Methods

### Method 1: Developer Mode (Recommended for Testing)

1. **Download the Extension Files**
   - Save all the extension files to a local folder (e.g., `table-formatter-extension/`)
   - Ensure you have all these files:
     - `manifest.json`
     - `enhanced-popup.html`
     - `enhanced-popup.js`
     - `background.js`
     - `content.js`
     - `styles.css`

2. **Add Extension Icon (Optional)**
   - Create an `icons/` folder in your extension directory
   - Add icon files named `icon16.png`, `icon48.png`, `icon128.png`
   - Or remove the icons section from `manifest.json` if you don't have icons

3. **Enable Developer Mode**
   - Open Chrome and go to `chrome://extensions/`
   - Toggle "Developer mode" ON (top-right corner)

4. **Load the Extension**
   - Click "Load unpacked"
   - Select your extension folder
   - The extension should appear in your extensions list

5. **Pin the Extension**
   - Click the puzzle piece icon (🧩) in Chrome toolbar
   - Find "Google Docs Table Formatter" and click the pin icon
   - The extension icon will now appear in your toolbar

### Method 2: Chrome Web Store (Future)

For broader distribution, this extension would need to be packaged and submitted to the Chrome Web Store following Google's developer guidelines.

## 🔑 OAuth Setup (For Direct Execution)

To enable **instant table formatting** without manual steps, set up Google OAuth:

### 1. First Load Extension to Get Extension ID

**IMPORTANT**: You need to load the extension first to get the Extension ID required for OAuth setup.

1. **Load Extension in Developer Mode**
   - Follow the basic installation steps above (Method 1: Developer Mode)
   - Load the unpacked extension in Chrome
   - Pin the extension to your toolbar

2. **Get Extension ID**
   - Go to `chrome://extensions/`
   - Find "Google Docs Table Formatter"
   - **Copy the Extension ID** (looks like: `abcdefghijklmnopqrstuvwxyz123456`)
   - Keep this ID handy - you'll need it for OAuth setup

### 2. Google Cloud Console Setup

1. **Create a Google Cloud Project**
   - Go to [Google Cloud Console](https://console.cloud.google.com)
   - Create a new project or select existing one
   - Note your project ID

2. **Enable Required APIs**
   - Go to "APIs & Services" > "Library"
   - Enable "Google Apps Script API"
   - Enable "Google Docs API"

3. **Configure OAuth Consent Screen**
   - Go to "APIs & Services" > "OAuth consent screen"
   - Choose "External" user type
   - Fill in required fields:
     - App name: "Table Formatter Extension"
     - User support email: Your email
     - Developer contact: Your email
   - Add scopes:
     - `https://www.googleapis.com/auth/script.projects`
     - `https://www.googleapis.com/auth/documents`

4. **Create OAuth 2.0 Credentials**
   - Go to "APIs & Services" > "Credentials"
   - Click "Create Credentials" > "OAuth 2.0 Client IDs"
   - Application type: "Chrome Extension"
   - Name: "Table Formatter Extension"
   - **Item ID**: Enter the Extension ID you copied from step 1.2
   - Click "Create"
   - Copy the generated Client ID

### 3. Update Extension Configuration

1. **Edit manifest.json**
   - Replace `YOUR_GOOGLE_CLIENT_ID` with your actual Client ID:
   ```json
   "oauth2": {
     "client_id": "YOUR_ACTUAL_CLIENT_ID.apps.googleusercontent.com",
     "scopes": [
       "https://www.googleapis.com/auth/script.projects",
       "https://www.googleapis.com/auth/documents"
     ]
   }
   ```

2. **Update enhanced-popup.js**
   - Replace `YOUR_GOOGLE_CLIENT_ID` in the CONFIG object with your Client ID

3. **Reload the Extension**
   - Go to `chrome://extensions/`
   - Click the refresh icon on your extension

## ✅ Verification

### Basic Extension Verification

1. **Open a Google Doc**
   - Go to [Google Docs](https://docs.google.com)
   - Open any document with tables

2. **Check Extension Indicators**
   - Look for a 📊 indicator in the top-right of the document
   - The extension icon should be active in your toolbar

3. **Test Quick Access**
   - Press `Ctrl+Shift+T` (or `Cmd+Shift+T` on Mac)
   - A formatting dialog should appear

4. **Test Popup**
   - Click the extension icon in your toolbar
   - The enhanced popup should show with authorization options

### OAuth Direct Execution Verification

1. **Authorize the Extension**
   - Click the extension icon
   - Click "🔑 Authorize Google Access"
   - Complete the Google OAuth flow
   - Status should change to "Authorized ✓"

2. **Test Direct Formatting**
   - Open a Google Doc with tables
   - Click "⚡ Format Tables Instantly"
   - Tables should format in 2-3 seconds

3. **Verify Results**
   - Tables should have professional formatting
   - Headers: Black background, white text, bold
   - Optimized column widths
   - Document margins adjusted

## 🎯 Usage Options

The extension offers **two execution methods**:

### Method 1: Direct Execution (Recommended)
**Speed**: ~2-3 seconds | **Steps**: 1 click | **Setup**: OAuth required

1. Authorize extension (one-time)
2. Click "⚡ Format Tables Instantly"
3. Done!

### Method 2: Manual Setup (Fallback)
**Speed**: ~30-60 seconds | **Steps**: 5-6 manual steps | **Setup**: None

1. Click "⚡ One-Click Setup" or "📋 Copy Script Code"
2. Go to Extensions > Apps Script
3. Paste the code
4. Save and run the script

## 🛠️ Troubleshooting

### Extension Not Loading
- Check that all files are in the correct folder
- Verify `manifest.json` syntax is correct
- Look for errors in `chrome://extensions/` developer mode
- Ensure you're using the enhanced popup files

### OAuth Authorization Issues
- **"Invalid Client ID"**: Check that Client ID is correctly set in manifest.json and enhanced-popup.js
- **"Access Denied"**: Verify APIs are enabled in Google Cloud Console
- **"Unauthorized"**: Check OAuth consent screen configuration
- **Token Expired**: Click "🔄 Refresh Authorization" in advanced options

### Direct Execution Not Working
- Ensure you're authorized (green "Authorized ✓" status)
- Check browser console for API errors
- Verify document permissions (must be editable)
- Try manual refresh of authorization

### Not Working on Google Docs
- Ensure you're on a `docs.google.com/document/*` URL
- Check the browser console for JavaScript errors
- Try refreshing the Google Doc page
- Verify extension has activeTab permission

### Popup Not Showing
- Verify enhanced popup files are present
- Check Chrome extension permissions
- Try reloading the extension
- Ensure manifest.json points to enhanced-popup.html

### Script Not Copying (Manual Method)
- Check browser clipboard permissions
- Try the manual copy option in the popup
- Ensure you're on a secure (HTTPS) connection

## 🔧 Customization

### Changing the Keyboard Shortcut
Edit `content.js` line that checks for key combinations:
```javascript
if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key === 'T') {
```

### Modifying the Indicator Position
Edit `content.js` indicator styling:
```javascript
indicator.style.cssText = `
  position: fixed;
  top: 60px;    // Change this value
  right: 20px;  // Change this value
  ...
`;
```

### Updating the Table Formatter Script
Edit the `FORMATTER_SCRIPT` constant in `enhanced-popup.js`, `background.js`, or `content.js` to modify the Google Apps Script code.

### Customizing OAuth Scopes
Add or modify scopes in `manifest.json` and `enhanced-popup.js` CONFIG object as needed.

## 🔒 Security & Permissions

The extension requests these permissions:

### Basic Permissions:
- **activeTab**: To interact with the current Google Doc
- **scripting**: To inject content scripts
- **storage**: To save OAuth tokens and preferences
- **identity**: For Google OAuth authentication

### OAuth Scopes (When Authorized):
- **script.projects**: Create and manage Apps Script projects
- **documents**: Read and format Google Docs tables

### Host Permissions:
- `https://docs.google.com/*` - Google Docs access
- `https://script.googleapis.com/*` - Apps Script API
- `https://www.googleapis.com/*` - Google APIs

## 📱 Mobile Support

This extension is designed for desktop Chrome. For mobile Google Docs table formatting:
- Use the standalone Google Apps Script approach
- Consider creating a mobile-optimized web app
- Use Google Docs' built-in mobile features

## 🆘 Support

If you encounter issues:

### General Issues:
1. Check the Chrome console (`F12`) for errors
2. Verify all file paths and permissions
3. Try reloading the extension
4. Test with a fresh Google Doc

### OAuth Issues:
1. Verify Google Cloud Console setup
2. Check API quotas and limits
3. Test with different Google account
4. Review OAuth consent screen settings

### API Issues:
1. Monitor API usage in Google Cloud Console
2. Check for rate limiting
3. Verify document permissions
4. Test with different document types

## 🔄 Updates

To update the extension:
1. Modify the extension files
2. Go to `chrome://extensions/`
3. Click the refresh icon on your extension
4. Test the changes in a Google Doc
5. For OAuth changes, users may need to re-authorize

## 🎉 Success Indicators

**Extension Working Correctly When:**
- ✅ 📊 Indicator appears in Google Docs
- ✅ Keyboard shortcut (`Ctrl+Shift+T`) opens dialog
- ✅ Extension popup shows authorization status
- ✅ Manual formatting options work (fallback)

**OAuth Working Correctly When:**
- ✅ Authorization completes without errors
- ✅ Status shows "Authorized ✓" with green checkmark
- ✅ "⚡ Format Tables Instantly" button is enabled
- ✅ Direct formatting completes in 2-3 seconds
- ✅ Tables receive professional formatting automatically

---

**🚀 Ready to format tables with professional styling in seconds!** 