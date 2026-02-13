function formatAllTables(documentId) {
  const doc = documentId ? DocumentApp.openById(documentId) : DocumentApp.getActiveDocument();
  const body = doc.getBody();
  
  // Set paper size to Tabloid (11" x 17") early in the process
  // Convert inches to points (72 points per inch)
  const tabloidWidth = 11 * 72;   // 792 points
  const tabloidHeight = 17 * 72;  // 1224 points
  
  try {
    body.setPageWidth(tabloidWidth);
    body.setPageHeight(tabloidHeight);
  } catch (error) {
    // Continue if page size setting fails
  }
  
  // Set document margins (0.43 inches = 31 points each side for 7.639 inch available width)
  // Note: With Tabloid paper (11" wide), available width with 31pt margins = 11" - (31+31)/72 = ~10.14"
  body.setMarginLeft(31);
  body.setMarginRight(31);
  body.setMarginTop(31);
  body.setMarginBottom(31);
  
  // Find all tables in the document
  var tables = [];
  var searchType = DocumentApp.ElementType.TABLE;
  var searchResult = null;
  
  // Search for all table elements (more robust than getTables())
  while (searchResult = body.findElement(searchType, searchResult)) {
    var table = searchResult.getElement().asTable();
    tables.push(table);
  }
  
  if (tables.length === 0) {
    return { success: false, message: 'No tables found in this document.' };
  }
  
  // Format TLDR sections first
  formatTLDRSections(body);

  // Replace [img][path] markers with actual images
  insertImagesFromMarkers(body);
  
  // Format each table
  tables.forEach(function(table, index) {
    try {
      // First, adjust column widths
      adjustTableWidth(table, body);
      
      // Then format all rows
      var numRows = table.getNumRows();
      var numCols = table.getRow(0).getNumCells();
      
      // Detect which columns are numeric
      var numericColumns = [];
      for (var colIndex = 0; colIndex < numCols; colIndex++) {
        numericColumns[colIndex] = isNumericColumn(table, colIndex);
      }
      
      for (var rowIndex = 0; rowIndex < numRows; rowIndex++) {
        var row = table.getRow(rowIndex);
        var numCells = row.getNumCells();
        
        for (var cellIndex = 0; cellIndex < numCells; cellIndex++) {
          var cell = row.getCell(cellIndex);
          var cellText = cell.editAsText();
          
          if (rowIndex === 0) {
            // Optional: insert clean line breaks for long multi-word headers (keep words together)
            try {
              var headerOriginal = cell.getText().trim();
              var headerWrapped = computeHeaderWrap(headerOriginal);
              if (headerWrapped && headerWrapped !== headerOriginal) {
                cellText.setText(headerWrapped);
              }
            } catch (wrapErr) {
              // Continue if header wrap fails
            }
            
            // Header row formatting
            cell.setBackgroundColor('#000000');
            cellText.setForegroundColor('#FFFFFF');
            cellText.setBold(true);
            cellText.setFontSize(10);
            // Center align header text for all lines/paragraphs
            try {
              var childCount = cell.getNumChildren();
              for (var cp = 0; cp < childCount; cp++) {
                var child = cell.getChild(cp);
                if (child.getType && child.getType() === DocumentApp.ElementType.PARAGRAPH) {
                  child.asParagraph().setAlignment(DocumentApp.HorizontalAlignment.CENTER);
                }
              }
            } catch (alignError) {
              // Fallback: continue without alignment
            }
          } else {
            // Body row formatting - set font size to 10
            cellText.setFontSize(10);
            
            // Center align if this is a numeric column, left align otherwise
            if (numericColumns[cellIndex]) {
              try {
                cell.getChild(0).asParagraph().setAlignment(DocumentApp.HorizontalAlignment.CENTER);
              } catch (alignError) {
                // Fallback: continue without alignment
              }
            } else {
              try {
                cell.getChild(0).asParagraph().setAlignment(DocumentApp.HorizontalAlignment.LEFT);
              } catch (alignError) {
                // Fallback: continue without alignment
              }
            }
          }
        }
      }
      
    } catch (error) {
      // Continue with other tables if one fails
    }
  });
  
  return { 
    success: true, 
    message: 'Successfully formatted ' + tables.length + ' table(s)!',
    tablesFormatted: tables.length
  };
}

function adjustTableWidth(table, body) {
  try {
    // Get document page width (in points)
    var pageWidth = body.getPageWidth();
    var marginLeft = body.getMarginLeft();
    var marginRight = body.getMarginRight();
    
    // Calculate available width (no additional padding beyond margins)
    var padding = 0;
    var availableWidth = pageWidth - marginLeft - marginRight - (padding * 2);
    
    // Get number of columns
    var numCols = table.getRow(0).getNumCells();
    
    // Calculate content-based column widths
    var columnWidths = calculateColumnWidths(table, availableWidth);
    
    // Set column widths
    for (var colIndex = 0; colIndex < numCols; colIndex++) {
      try {
        table.setColumnWidth(colIndex, columnWidths[colIndex]);
      } catch (colError) {
        // Continue if column width setting fails
      }
    }
    
  } catch (error) {
    // Continue if table width adjustment fails
  }
}

function calculateColumnWidths(table, totalWidth) {
  var numRows = table.getNumRows();
  var numCols = table.getRow(0).getNumCells();
  var columnWidths = [];
  var columnMetrics = [];
  
  // Analyze each column's content requirements (separate header vs data)
  for (var colIndex = 0; colIndex < numCols; colIndex++) {
    var headerText = '';
    var headerLen = 0;
    try {
      headerText = table.getRow(0).getCell(colIndex).getText().trim();
      // Use wrapped header to avoid over-weighting long multi-word headers
      var wrapped = computeHeaderWrap(headerText);
      if (wrapped && wrapped.indexOf('\n') !== -1) {
        var lines = wrapped.split('\n');
        var longest = 0;
        for (var li = 0; li < lines.length; li++) {
          longest = Math.max(longest, lines[li].trim().length);
        }
        headerLen = longest; // effective header length = longest line after wrap
      } else {
        headerLen = headerText.length;
      }
    } catch (e) {
      // ignore
    }

    var dataMaxLen = 0;
    var dataHasNumbers = false;
    var longestNumber = 0;
    var longestDataText = '';
    
    // Check content in each DATA row for this column (skip header row 0)
    for (var rowIndex = 1; rowIndex < numRows; rowIndex++) {
      try {
        var cell = table.getRow(rowIndex).getCell(colIndex);
        var text = cell.getText().trim();
        
        if (text.length > dataMaxLen) {
          dataMaxLen = text.length;
          longestDataText = text;
        }
        
        if (isNumericLike(text)) {
          dataHasNumbers = true;
          longestNumber = Math.max(longestNumber, text.length);
        }
      } catch (e) {
        // Skip if cell doesn't exist
      }
    }
    
    columnMetrics[colIndex] = {
      header: headerText,
      headerLen: headerLen,
      dataMaxLen: dataMaxLen,
      dataHasNumbers: dataHasNumbers,
      longestNumber: longestNumber,
      longestDataText: longestDataText,
      isNumeric: isNumericColumn(table, colIndex),
      weightedLength: 0,
      baseAssigned: 0
    };
  }
  
  // Calculate base widths with priority applied to DATA only; headers do not get numeric boost
  var totalWeightedLength = 0;
  for (var colIndex = 0; colIndex < numCols; colIndex++) {
    var m = columnMetrics[colIndex];

    var weightedData = m.dataMaxLen;
    if (m.isNumeric || m.dataHasNumbers) {
      weightedData = Math.max(m.dataMaxLen * 1.25, 14); // reduced numeric floor from 18 -> 14
    } else {
      if (colIndex === 0 || Math.max(m.headerLen, m.dataMaxLen) > 20) {
        weightedData = Math.max(m.dataMaxLen * 1.2, 12); // give long text data a bit more
      } else {
        weightedData = Math.max(m.dataMaxLen, 10);
      }
    }

    // Header length acts as a floor but is NOT multiplied by numeric factor
    var baseLength = Math.max(weightedData, m.headerLen);

    m.weightedLength = baseLength;
    m.baseAssigned = baseLength;
    totalWeightedLength += baseLength;
  }
  
  // Distribute available width based on weighted lengths
  var columnWidthsPreScale = [];
  for (var colIndex = 0; colIndex < numCols; colIndex++) {
    var metrics = columnMetrics[colIndex];
    var proportion = metrics.weightedLength / totalWeightedLength;
    var columnWidth = totalWidth * proportion;
    
    // Set minimum widths based on content type and priority (use DATA-based numeric flag)
    if (metrics.isNumeric || metrics.dataHasNumbers) {
      columnWidth = Math.max(columnWidth, 85);
    } else if (colIndex === 0 || Math.max(metrics.headerLen, metrics.dataMaxLen) > 20) {
      columnWidth = Math.max(columnWidth, 90);
    } else {
      columnWidth = Math.max(columnWidth, 55);
    }
    
    metrics.preScaleWidth = columnWidth;
    columnWidths[colIndex] = columnWidth;
    columnWidthsPreScale[colIndex] = columnWidth;
  }
  
  // Adjust if total exceeds available width
  var totalCalculatedWidth = columnWidths.reduce(function(sum, width) {
    return sum + width;
  }, 0);
  
  if (totalCalculatedWidth > totalWidth) {
    var scaleFactor = totalWidth / totalCalculatedWidth;
    
    // Apply scaling with priority protection: Numbers > Text > Headers
    for (var colIndex = 0; colIndex < numCols; colIndex++) {
      var metrics = columnMetrics[colIndex];
      if (metrics.isNumeric || metrics.dataHasNumbers) {
        columnWidths[colIndex] = Math.max(columnWidths[colIndex] * Math.max(scaleFactor, 0.85), 80);
      } else if (colIndex === 0 || Math.max(metrics.headerLen, metrics.dataMaxLen) > 20) {
        columnWidths[colIndex] = Math.max(columnWidths[colIndex] * Math.max(scaleFactor, 0.75), 70);
      } else {
        columnWidths[colIndex] = Math.max(columnWidths[colIndex] * scaleFactor, 45);
      }
    }
    
    // Final guarantee: ensure total width never exceeds available width
    var finalTotalWidth = columnWidths.reduce(function(sum, width) {
      return sum + width;
    }, 0);
    
    if (finalTotalWidth > totalWidth) {
      var finalScaleFactor = totalWidth / finalTotalWidth;
      for (var colIndex = 0; colIndex < numCols; colIndex++) {
        columnWidths[colIndex] = columnWidths[colIndex] * finalScaleFactor;
      }
    }
  }
  
  return columnWidths;
}

// Helper to detect numeric-like values, including optional +/- sign, currency, percent, thousands separators,
// and a trailing 'pp' suffix indicating percentage points
function isNumericLike(text) {
  if (text === null || text === undefined) return false;
  var trimmed = String(text).trim();
  if (trimmed === '') return false;

  var lower = trimmed.toLowerCase();
  // If ends with 'pp' (percentage points), strip the suffix for numeric evaluation
  if (lower.endsWith('pp')) {
    lower = lower.slice(0, -2).trim();
  }

  // Normalize Unicode minus and dashes (U+2212, U+2013, U+2014) to ASCII hyphen-minus
  lower = lower.replace(/[−–—]/g, '-');

  // Remove currency symbols, percent signs, spaces, and commas (thousands separators)
  var clean = lower.replace(/[$%,\s,]/g, '');

  // Accept optional leading +/-, digits, and optional decimal part
  return /^[\+\-]?\d+(?:\.\d+)?$/.test(clean);
}

function isNumericColumn(table, colIndex) {
  // Determine if a column contains primarily numeric values
  var numRows = table.getNumRows();
  var numericCount = 0;
  var totalCount = 0;
  
  // Start from row 1 (skip header) to analyze data content
  for (var rowIndex = 1; rowIndex < numRows; rowIndex++) {
    try {
      var cell = table.getRow(rowIndex).getCell(colIndex);
      var text = cell.getText().trim();
      
      if (text.length > 0) {
        totalCount++;
        
        // Check if text looks numeric (accepts +/-, currency, %, commas, and 'pp' suffix)
        if (isNumericLike(text)) {
          numericCount++;
        }
      }
    } catch (e) {
      // Skip if cell doesn't exist
    }
  }
  
  // Consider column numeric if 60% or more of non-empty cells are numeric
  var threshold = 0.6;
  var isNumeric = totalCount > 0 && (numericCount / totalCount) >= threshold;
  
  return isNumeric;
}

function formatTLDRSections(body) {
  // Find the first TLDR section (Heading 2 style) and convert it to a formatted table
  var paragraphs = body.getParagraphs();
  
  for (var i = 0; i < paragraphs.length; i++) {
    var paragraph = paragraphs[i];
    var text = paragraph.getText().trim();
    var heading = paragraph.getHeading();
    
    // Check if this is a Heading 2 that contains "TLDR" (case insensitive)
    if (heading === DocumentApp.ParagraphHeading.HEADING2 && text.match(/TLDR/i)) {
      // Found the first TLDR Heading 2, now collect the content until we hit another heading or end
      var tldrContent = [];
      var j = i + 1;
      
      // Collect subsequent paragraphs that are part of the TLDR section
      while (j < paragraphs.length) {
        var nextParagraph = paragraphs[j];
        var nextText = nextParagraph.getText(); // full text to retain style positions
        var trimmed = nextText.trim();
        var nextHeading = nextParagraph.getHeading();
        
        // Stop if we hit another heading (any level)
        if (nextHeading !== DocumentApp.ParagraphHeading.NORMAL) {
          break;
        }
        
        // Preserve blank lines as breaks; include non-empty text with bold ranges
        if (trimmed === '') {
          tldrContent.push({ blank: true });
        } else {
          try {
            var txt = nextParagraph.editAsText();
            var indices = txt.getTextAttributeIndices();
            var startOffset = 0;
            // Compute left trim offset so we can realign bold ranges to trimmed text
            var leftTrim = nextText.search(/\S/);
            if (leftTrim < 0) leftTrim = 0;
            var trimmedLen = trimmed.length;
            var boldRanges = [];
            for (var ri = 0; ri < indices.length; ri++) {
              var segStart = indices[ri];
              var segEnd = (ri + 1 < indices.length) ? indices[ri + 1] - 1 : (nextText.length - 1);
              // If this segment starts before leftTrim, or ends after trimmed end, clip
              var overStart = Math.max(segStart - leftTrim, 0);
              var overEnd = Math.min(segEnd - leftTrim, trimmedLen - 1);
              if (overStart <= overEnd) {
                if (txt.isBold(segStart)) {
                  boldRanges.push([overStart, overEnd]);
                }
              }
            }
            tldrContent.push({ text: trimmed, bold: boldRanges });
          } catch (e) {
            // Fallback: add as plain text
            tldrContent.push({ text: trimmed, bold: [] });
          }
        }
        j++;
      }
      
      if (tldrContent.length > 0) {
        // Create a table to replace the TLDR content
        createTLDRTable(body, paragraph, tldrContent, j - 1);
        
        // Remove the original paragraphs (work backwards to maintain indices)
        for (var k = j - 1; k > i; k--) {
          try {
            body.removeChild(paragraphs[k]);
          } catch (e) {
            // Continue if removal fails
          }
        }
        
        // Remove the TLDR header paragraph
        try {
          body.removeChild(paragraph);
        } catch (e) {
          // Continue if removal fails
        }
      }
      
      // Exit after processing the first TLDR section
      break;
    }
  }
}

function createTLDRTable(body, insertAfter, content, lastIndex) {
  try {
    // Find the position to insert the table
    var childIndex = body.getChildIndex(insertAfter);
    
    // Create a positioning paragraph before the table to control spacing
    var positioningPara = body.insertParagraph(childIndex + 1, '');
    positioningPara.setSpacingBefore(0.13 * 72); // Top margin in points
    positioningPara.setIndentStart(-0.1 * 72); // X position: -0.1 inch
    
    // Create a single-cell table
    var table = body.insertTable(childIndex + 2, [['']]);
    
    // Set table-level attributes for better positioning
    table.setAttributes({
      [DocumentApp.Attribute.MARGIN_TOP]: 0.13 * 72,
      [DocumentApp.Attribute.MARGIN_BOTTOM]: 0.13 * 72,
      [DocumentApp.Attribute.MARGIN_LEFT]: 0.13 * 72,
      [DocumentApp.Attribute.MARGIN_RIGHT]: 0.13 * 72
    });
    
    // Get the single cell
    var cell = table.getRow(0).getCell(0);
    
    // Set table and cell styling
    table.setBorderWidth(1);
    table.setBorderColor('#000000'); // Black border
    
    // Calculate column width based on actual available width
    var pageWidth = body.getPageWidth();
    var marginLeft = body.getMarginLeft();
    var marginRight = body.getMarginRight();
    var availableWidth = pageWidth - marginLeft - marginRight;
    var columnWidthPoints = availableWidth; // Use full available width
    
    try {
      table.setColumnWidth(0, columnWidthPoints);
    } catch (widthError) {
      try {
        table.setColumnWidth(0, 551.8);
      } catch (fallbackError) {
        // Continue without width setting
      }
    }
    
    // Set cell background to light grey
    cell.setBackgroundColor('#f5f5f5');
    
    // Set cell padding to 0.069 inches (4.968 points)
    var paddingPoints = 0.069 * 72;
    cell.setPaddingTop(paddingPoints);
    cell.setPaddingBottom(paddingPoints);
    cell.setPaddingLeft(paddingPoints);
    cell.setPaddingRight(paddingPoints);
    
    // Build the complete text while preserving blank lines and avoiding extra trailing break
    var fullText = 'TLDR\n\n';
    for (var ci = 0; ci < content.length; ci++) {
      var item = content[ci];
      if (item.blank) {
        fullText += '\n';
      } else {
        fullText += '• ' + (item.text || '') + '\n';
      }
    }
    // Remove one trailing newline if present
    if (fullText.endsWith('\n')) {
      fullText = fullText.substring(0, fullText.length - 1);
    }
    
    // Set the complete text
    var cellText = cell.editAsText();
    cellText.setText(fullText);
    
    // Format the TLDR header
    cellText.setFontSize(0, 4, 11);
    cellText.setBold(0, 4, true);
    
    // Apply formatting for bullets using original bold ranges
    var currentIndex = 6; // position after "TLDR\n\n"
    var totalLength = cellText.getText().length;
    for (var bi = 0; bi < content.length; bi++) {
      var entry = content[bi];
      if (entry.blank) {
        if (currentIndex < totalLength) {
          currentIndex += 1; // consume one newline
        }
        continue;
      }
      var textVal = entry.text || '';
      var bulletLen = 2 + textVal.length; // '• ' + text
      var start = currentIndex;
      var end = Math.min(currentIndex + bulletLen - 1, totalLength - 1);
      
      if (start <= end) {
        try {
          cellText.setFontSize(start, end, 11);
          // baseline: not bold
          cellText.setBold(start, end, false);
          // apply bold to captured ranges (shifted by '• ')
          if (entry.bold && entry.bold.length > 0) {
            for (var br = 0; br < entry.bold.length; br++) {
              var brStart = entry.bold[br][0];
              var brEnd = entry.bold[br][1];
              if (brStart <= brEnd && brStart >= 0) {
                var absStart = start + 2 + brStart;
                var absEnd = Math.min(start + 2 + brEnd, totalLength - 1);
                if (absStart <= absEnd) {
                  cellText.setBold(absStart, absEnd, true);
                }
              }
            }
          }
        } catch (e) {
          // continue if formatting fails
        }
      }
      // Advance index: bullet plus one newline if exists
      currentIndex = end + 1;
      if (currentIndex < totalLength && cellText.getText().charAt(currentIndex) === '\n') {
        currentIndex += 1;
      }
      if (currentIndex >= totalLength) {
        currentIndex = totalLength;
      }
    }
    
    // Set overall cell alignment
    try {
      cell.getChild(0).asParagraph().setAlignment(DocumentApp.HorizontalAlignment.LEFT);
    } catch (alignError) {
      // Continue without alignment if it fails
    }
    
    // Create a spacing paragraph after the table for bottom margin
    var spacingPara = body.insertParagraph(childIndex + 3, '');
    spacingPara.setSpacingAfter(0.13 * 72);
    
  } catch (error) {
    // Continue if table creation fails
  }
}

// Find [img][path/to/file.png] markers in the document and replace them with the actual image inline
function insertImagesFromMarkers(body) {
  try {
    var pattern = '\\[img\\]\\[([^\\]]+)\\]';

    // Compute available content width (match table width logic)
    var pageWidthPts = body.getPageWidth();
    var marginLeftPts = body.getMarginLeft();
    var marginRightPts = body.getMarginRight();
    var availableWidthPts = pageWidthPts - marginLeftPts - marginRightPts; // points @72 DPI

    // Convert document points (72/in) to image sizing units (Docs image width behaves like 96 px/in)
    var POINTS_PER_INCH = 72;
    var IMAGE_DPI = 96;
    var availableWidthPx = Math.round(availableWidthPts * IMAGE_DPI / POINTS_PER_INCH);

    // Collect all matches first to avoid mutation issues during iteration
    var matches = [];
    var result = body.findText(pattern);
    while (result) {
      matches.push(result);
      result = body.findText(pattern, result);
    }

    if (matches.length === 0) {
      return;
    }

    // Process from last to first so offsets in earlier elements remain valid
    for (var i = matches.length - 1; i >= 0; i--) {
      try {
        var rangeEl = matches[i];
        var textEl = rangeEl.getElement().asText();
        var start = rangeEl.getStartOffset();
        var endIncl = rangeEl.getEndOffsetInclusive();
        var fullText = textEl.getText();
        var matchText = fullText.substring(start, endIncl + 1);
        
        // Extract path from marker
        var pathMatch = matchText.match(/^\[img\]\[([^\]]+)\]$/i);
        if (!pathMatch) {
          continue;
        }
        var path = pathMatch[1].trim();
        if (!path) {
          continue;
        }

        var file = resolveDriveFileByPath(path);
        if (!file) {
          // If we cannot resolve the path, keep the marker text for visibility
          continue;
        }

        var blob = file.getBlob();

        // Compute prefix and suffix around the marker
        var prefix = fullText.substring(0, start);
        var suffix = fullText.substring(endIncl + 1);

        // Keep prefix in the current text node
        textEl.setText(prefix);

        // Insert image after the prefix text node
        var paragraph = textEl.getParent().asParagraph();
        var childIndex = paragraph.getChildIndex(textEl);
        var inlineImage = paragraph.insertInlineImage(childIndex + 1, blob);

        // Resize image to fit available content width (converted to image units), preserving aspect ratio
        try {
          var imgWidthUnit = inlineImage.getWidth(); // behaves like px @96 DPI
          var imgHeightUnit = inlineImage.getHeight();
          var targetWidthUnit = availableWidthPx; // use px-like units for images
          var scale = imgWidthUnit > 0 ? (targetWidthUnit / imgWidthUnit) : 1;
          var targetHeightUnit = imgHeightUnit > 0 ? Math.round(imgHeightUnit * scale) : imgHeightUnit;

          if (imgWidthUnit > 0 && targetWidthUnit > 0) {
            inlineImage.setWidth(targetWidthUnit);
            if (targetHeightUnit > 0) {
              inlineImage.setHeight(targetHeightUnit);
            }
          }
        } catch (resizeErr) {
          // Continue if resize fails
        }

        // Insert suffix as a new text node after the image
        if (suffix && suffix.length > 0) {
          paragraph.insertText(childIndex + 2, suffix);
        }

        // Continue to next match (processing in reverse order is safe)
      } catch (innerErr) {
        // Continue on marker replacement error
      }
    }
  } catch (err) {
    // Continue if image insertion fails
  }
}

// Resolve a Drive File by an absolute-like path under My Drive, e.g.,
// "cursor-analytics/tools/auto-bizops/projects/.../name.png"
function resolveDriveFileByPath(path) {
  try {
    var parts = String(path).split('/').filter(function(p) { return p && p.trim() !== ''; });
    if (parts.length === 0) {
      return null;
    }

    // Allow (and ignore) an optional leading "My Drive" segment
    if (parts[0].toLowerCase() === 'my drive') {
      parts = parts.slice(1);
      if (parts.length === 0) {
        return null;
      }
    }

    var fileName = parts[parts.length - 1];

    // Start from any folder named as the first segment (search globally)
    var firstSegment = parts[0];
    var candidateRoots = DriveApp.getFoldersByName(firstSegment);
    
    while (candidateRoots.hasNext()) {
      var currentFolder = candidateRoots.next();
      var validPath = true;

      // Walk down each subsequent folder segment
      for (var i = 1; i < parts.length - 1; i++) {
        var segment = parts[i];
        var subFolders = currentFolder.getFoldersByName(segment);
        if (!subFolders.hasNext()) {
          validPath = false;
          break;
        }
        currentFolder = subFolders.next();
      }

      if (!validPath) {
        continue;
      }

      // Find the file by name in the final folder
      var files = currentFolder.getFilesByName(fileName);
      if (files.hasNext()) {
        return files.next();
      }
    }

    return null;
  } catch (e) {
    return null;
  }
}

// Helper to manually trigger Drive authorization from the Apps Script editor
function testDriveAuth() {
  // Attempt a simple Drive call to force the OAuth prompt when run from the editor
  var it = DriveApp.getFoldersByName('cursor-analytics');
}

function doGet(e) {
  // Intentionally do not catch errors so the authorization page can be shown if needed
  DriveApp.getStorageUsed();
  return ContentService.createTextOutput('OK').setMimeType(ContentService.MimeType.TEXT);
}

// Compute a clean header wrap by inserting a newline at a word boundary close to mid-length.
// Only applies to headers with multiple words and length above a threshold to avoid over-wrapping.
function computeHeaderWrap(text) {
  if (!text) return text;
  if (text.indexOf('\n') !== -1) return text; // already wrapped
  var trimmed = String(text).trim();
  // Require at least two words
  var words = trimmed.split(/\s+/);
  if (words.length < 2) return trimmed;
  // Avoid wrapping very short headers
  if (trimmed.length < 16) return trimmed;
  
  // Find split between words that balances line lengths (by characters)
  var totalLen = trimmed.length;
  var bestIdx = 1;
  var bestDiff = Number.POSITIVE_INFINITY;
  var running = 0;
  for (var i = 0; i < words.length - 1; i++) {
    running += words[i].length;
    var leftLen = running + i; // add spaces between completed words
    var rightLen = totalLen - leftLen - 1; // minus one space at split
    var diff = Math.abs(leftLen - rightLen);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestIdx = i + 1;
    }
  }
  
  var left = words.slice(0, bestIdx).join(' ');
  var right = words.slice(bestIdx).join(' ');
  return left + '\n' + right;
}
