# Google Apps Script Table Formatter

This folder contains Google Apps Script files for automatically formatting tables in Google Docs with professional styling and optimal column widths.

## 📁 Files Overview

### **format_table_headers.gs**
- **Purpose:** Main script with custom menu integration for individual Google Docs
- **Features:** Full table formatting with custom "Table Formatting" menu
- **Usage:** Copy into any Google Doc's Apps Script editor
- **Best for:** Documents you use frequently

### **standalone_table_formatter.gs** 
- **Purpose:** Standalone script that works with any Google Doc from script.google.com
- **Features:** Can format tables in any currently open Google Doc
- **Usage:** Save as a project at script.google.com, run on any doc
- **Best for:** Global formatting across multiple documents

### **quick_copy_script.gs**
- **Purpose:** Streamlined version optimized for quick copying and pasting
- **Features:** Compact code, same functionality, faster to copy
- **Usage:** Template method - copy from one doc to another quickly
- **Best for:** Rapid deployment to multiple documents

### **quick_setup_instructions.md**
- **Purpose:** Step-by-step guide for different installation methods
- **Content:** Template method, bookmark method, add-on development
- **Usage:** Reference guide for setup options

## 🎯 What the Scripts Do

All scripts provide the same core functionality:

### **Table Formatting:**
- **Headers:** Black background, white text, bold, centered, font size 10
- **Body text:** Font size 10 for compact display
- **Numeric columns:** Auto-detected and center-aligned
- **Text columns:** Left-aligned for readability

### **Layout Optimization:**
- **Margins:** Reduced to 31 points (0.43") for maximum table space
- **Table width:** Optimized to 550 points for better space utilization
- **Column widths:** Content-aware proportional sizing

### **Smart Detection:**
- **Numeric columns:** Automatically detects numbers, percentages, currency
- **Content-based widths:** Analyzes text length to optimize column sizing
- **Error handling:** Graceful handling of edge cases

## 🚀 Recommended Usage

1. **For personal use:** Use `quick_copy_script.gs` with template method
2. **For team sharing:** Deploy `standalone_table_formatter.gs` as shared resource
3. **For frequent docs:** Install `format_table_headers.gs` in specific documents

## 📋 Quick Start

1. Choose your preferred script based on usage pattern
2. Follow instructions in `quick_setup_instructions.md`
3. Format tables with professional styling in seconds!

---
*Created for efficient Google Docs table formatting and improved document presentation.* 