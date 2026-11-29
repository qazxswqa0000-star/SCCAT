// =========================================================================
// Satkhira Cyber Crime Alert Team — Google Apps Script Backend
// =========================================================================

function doGet(e) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    if (!ss) {
      throw new Error("Bind this Apps Script project to the Google Sheet.");
    }

    const readSheet = (sheetName) => {
      const sheet = ss.getSheetByName(sheetName);
      if (!sheet) return [];

      const data = sheet.getDataRange().getValues();
      if (data.length < 2) return [];

      const headers = data[0].map((header) => String(header).toLowerCase().trim());
      return data
        .slice(1)
        .filter((row) => row.some((cell) => cell !== ""))
        .map((row) => {
          const obj = {};
          headers.forEach((header, idx) => {
            obj[header] = row[idx] !== undefined ? String(row[idx]).trim() : "";
          });
          return obj;
        });
    };

    const payload = {
      status: "success",
      updatedAt: new Date().toISOString(),
      settings: readSheet("Settings"),
      gallery: readSheet("Gallery"),
      team: readSheet("Team"),
      notices: readSheet("Notices")
    };

    return jsonOutput_(payload);
  } catch (err) {
    return jsonOutput_({ status: "error", message: String(err) });
  }
}

function doPost(e) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    if (!ss) {
      throw new Error("Bind this Apps Script project to the Google Sheet.");
    }

    let reportSheet = ss.getSheetByName("Reports");
    if (!reportSheet) {
      reportSheet = ss.insertSheet("Reports");
      reportSheet.appendRow([
        "Ticket ID",
        "Date & Time (BD)",
        "Victim Name",
        "Phone / WhatsApp",
        "Upazila",
        "Issue Category",
        "Suspect Link / Number",
        "Details",
        "Status"
      ]);
      reportSheet.getRange("A1:I1").setFontWeight("bold").setBackground("#E2E8F0");
      reportSheet.setFrozenRows(1);
    }

    const rawData = e && e.postData && e.postData.contents ? e.postData.contents : "{}";
    const data = JSON.parse(rawData);
    const bdTime = Utilities.formatDate(
      new Date(),
      "Asia/Dhaka",
      "dd-MM-yyyy hh:mm:ss a"
    );

    reportSheet.appendRow([
      safeCellValue_(data.ticketId, "N/A"),
      bdTime,
      safeCellValue_(data.name, "নাম প্রকাশে অনিচ্ছুক"),
      safeCellValue_(data.phone, ""),
      safeCellValue_(data.upazila, ""),
      safeCellValue_(data.category, ""),
      safeCellValue_(data.suspect, "দেওয়া হয়নি"),
      safeCellValue_(data.details, ""),
      "Pending"
    ]);

    return jsonOutput_({ status: "success", ticketId: data.ticketId });
  } catch (err) {
    return jsonOutput_({ status: "error", message: String(err) });
  }
}

function safeCellValue_(value, fallback) {
  const text = value === undefined || value === null || value === ""
    ? fallback
    : String(value).trim();
  return /^[\s]*[=+\-@]/.test(text) ? "'" + text : text;
}

function jsonOutput_(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}
