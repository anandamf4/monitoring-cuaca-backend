const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;

/* ======================
   CONTOH API
====================== */
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

/* =========================
   HELPER: FORMAT DATE (YYYYMMDD)
========================= */
function formatDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}${m}${d}`;
}

/* =========================
   HELPER: GENERATE DATE LIST
   startOffset:
     0 → hari ini
     1 → H+1 (forecast)
========================= */
function generateDates({ maxBack = 7, startOffset = 0 }) {
  const today = new Date();
  const dates = [];

  for (let i = 0; i <= maxBack; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + startOffset - i);
    dates.push(formatDate(d));
  }

  return dates;
}

/* =========================
   🔥 HELPER UNIVERSAL URL ENGINE
   (SATU-SATUNYA MESIN URL)
========================= */
function generateUrlCandidates({
  baseUrl,
  pattern,
  dates,
  hours = [],
  extensions = ["png", "jpg", "jpeg", "webp", "gif"]
}) {
  const urls = [];

  for (const date of dates) {
    const hourList = hours.length ? hours : [""];
    for (const hour of hourList) {
      for (const ext of extensions) {
        urls.push(
          baseUrl +
            pattern
              .replace("{DATE}", date)
              .replace("{HOUR}", hour)
              .replace("{EXT}", ext)
        );
      }
    }
  }

  return urls;
}

/* =====================================================
   API: STREAMLINE 925 mb (00 & 12 UTC)
===================================================== */
app.get("/api/streamline-925", (req, res) => {
  const baseUrl =
    "https://web-meteo.bmkg.go.id/media/data/bmkg/streamline/";

  const dates = generateDates({ maxBack: 7 });

  res.json({
    variable: "streamline_925",
    images: [
      {
        title: "Streamline 925 mb (00 UTC)",
        hour: "00",
        urls: generateUrlCandidates({
          baseUrl,
          dates,
          hours: ["00"],
          pattern:
            "T_PGXA15_C_WIIX_{DATE}{HOUR}0000.STREAMLINES925.{EXT}"
        })
      },
      {
        title: "Streamline 925 mb (12 UTC)",
        hour: "12",
        urls: generateUrlCandidates({
          baseUrl,
          dates,
          hours: ["12"],
          pattern:
            "T_PGXA15_C_WIIX_{DATE}{HOUR}0000.STREAMLINES925.{EXT}"
        })
      }
    ]
  });
});

/* =====================================================
   API: STREAMLINE FORECAST (H+1)
===================================================== */
app.get("/api/streamline-forecast", (req, res) => {
  const baseUrl =
    "https://web-meteo.bmkg.go.id/media/data/bmkg/Angin3000ft/";

  const dates = generateDates({
    startOffset: 1,
    maxBack: 7
  });

  res.json({
    variable: "streamline_forecast",
    title: "Streamline 3000 ft Forecast",
    urls: generateUrlCandidates({
      baseUrl,
      dates,
      pattern: "Streamline_{DATE}070000.{EXT}"
    })
  });
});

/* =====================================================
   API: NINO 3.4 FORECAST (fallback panjang)
===================================================== */
app.get("/api/nino34-forecast", (req, res) => {
  const baseUrl =
    "https://www.bom.gov.au/climate/ocean/outlooks/archive/";

  const dates = generateDates({ maxBack: 15 });

  res.json({
    variable: "nino34_forecast",
    title: "Niño 3.4 Forecast",
    urls: generateUrlCandidates({
      baseUrl,
      dates,
      pattern:
        "{DATE}/plumes/sstOutlooks.rnino34.hr.{EXT}"
    })
  });
});

/* =====================================================
   API: IOD FORECAST (fallback panjang)
===================================================== */
app.get("/api/iod-forecast", (req, res) => {
  const baseUrl =
    "https://www.bom.gov.au/climate/ocean/outlooks/archive/";

  const dates = generateDates({ maxBack: 15 });

  res.json({
    variable: "iod_forecast",
    title: "IOD Forecast",
    urls: generateUrlCandidates({
      baseUrl,
      dates,
      pattern:
        "{DATE}/plumes/sstOutlooks.iod.hr.{EXT}"
    })
  });
});

/* =====================================================
   API: ISOBAR (00 & 12 UTC)
===================================================== */
app.get("/api/isobar", (req, res) => {
  const baseUrl =
    "https://web-meteo.bmkg.go.id/media/data/bmkg/mfy/ecmwf/prakiraan/isobar2/";

  const dates = generateDates({ maxBack: 7 });

  res.json({
    variable: "isobar",
    title: "Isobar IFS Forecast",
    urls: generateUrlCandidates({
      baseUrl,
      dates,
      hours: ["00", "12"],
      pattern:
        "Isobar_slp_ifs0p125_{DATE}{HOUR}0000.{EXT}"
    })
  });
});

/* =====================================================
   API: RH (850 / 700 / 500)
===================================================== */
app.get("/api/rh/:level", (req, res) => {
  const level = req.params.level;

  const baseUrl =
    "https://web-meteo.bmkg.go.id/media/data/bmkg/mfy/ecmwf/prakiraan/Backup/RH/";

  const dates = generateDates({ maxBack: 7 });

  res.json({
    variable: `rh_${level}`,
    title: `RH ${level} mb IFS Forecast`,
    urls: generateUrlCandidates({
      baseUrl,
      dates,
      hours: ["00", "12"],
      pattern:
        `rh_ifs0p125_${level}mb_{DATE}{HOUR}0000.{EXT}`
    })
  });
});

/* =====================================================
   API: STABILITY INDEX (KI / SI / LI)
===================================================== */
app.get("/api/index/:type", (req, res) => {
  const type = req.params.type.toUpperCase();

  const baseUrl =
    `https://web-meteo.bmkg.go.id/media/data/bmkg/mfy/ecmwf/prakiraan/Backup/${type}/`;

  const dates = generateDates({ maxBack: 7 });

  res.json({
    variable: type,
    title: `${type} IFS Forecast`,
    urls: generateUrlCandidates({
      baseUrl,
      dates,
      hours: ["00", "12"],
      pattern:
        `${type.toLowerCase()}_ifs0p125_sfc_{DATE}{HOUR}0000.{EXT}`
    })
  });
});

/* ======================
      START SERVER
====================== */

app.listen(PORT, () => {
  console.log(`✅ Server jalan di port ${PORT}`);
});