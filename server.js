const express = require("express");
const fs = require("fs");
const path = require("path");
const app = express();

const PORT = process.env.PORT || 3000;

// Where to store data (set DATA_DIR=/data on Render if you attach a disk)
const DATA_DIR = process.env.DATA_DIR || ".";
fs.mkdirSync(DATA_DIR, { recursive: true });
const EMP_FILE = path.join(DATA_DIR, "employees.json");
const SCH_FILE = path.join(DATA_DIR, "schedule.json");

app.set("view engine", "ejs");
app.use(express.urlencoded({ extended: true }));

// -------- Load data --------
let employees = [];
let schedule = {};
if (fs.existsSync(EMP_FILE)) employees = JSON.parse(fs.readFileSync(EMP_FILE, "utf8"));
if (fs.existsSync(SCH_FILE)) schedule = JSON.parse(fs.readFileSync(SCH_FILE, "utf8"));

function saveData() {
  fs.writeFileSync(EMP_FILE, JSON.stringify(employees, null, 2));
  fs.writeFileSync(SCH_FILE, JSON.stringify(schedule, null, 2));
}

// -------- Routes --------
app.get("/", (req, res) => res.render("home", { employees, schedule }));

app.get("/employees", (req, res) => res.render("employees", { employees }));

app.post("/add-employee", (req, res) => {
  employees.push({ name: req.body.name, phone: req.body.phone });
  saveData();
  if (req.headers.referer && req.headers.referer.includes("/employees")) return res.redirect("/employees");
  res.redirect("/");
});

app.post("/delete-employee", (req, res) => {
  const { name } = req.body;
  employees = employees.filter(e => e.name !== name);
  for (const day in schedule) {
    schedule[day] = schedule[day].filter(w => w !== name);
    if (schedule[day].length === 0) delete schedule[day];
  }
  saveData();
  res.redirect("/employees");
});

app.post("/edit-employee", (req, res) => {
  const { oldName, newName, phone } = req.body;
  employees = employees.map(e => (e.name === oldName ? { name: newName, phone } : e));
  for (const day in schedule) {
    schedule[day] = schedule[day].map(w => (w === oldName ? newName : w));
  }
  saveData();
  res.redirect("/employees");
});

app.get("/schedule", (req, res) => res.render("schedule", { employees, schedule }));

app.post("/make-schedule", (req, res) => {
  const { date } = req.body;
  const selected = Array.isArray(req.body.selectedEmployees)
    ? req.body.selectedEmployees
    : req.body.selectedEmployees ? [req.body.selectedEmployees] : [];
  if (!date) return res.redirect("back");
  schedule[date] = selected;
  saveData();
  res.redirect("/schedule");
});

app.post("/delete-schedule", (req, res) => {
  const { date } = req.body;
  if (schedule[date]) delete schedule[date];
  saveData();
  res.redirect("/schedule");
});

app.post("/delete-schedule-employee", (req, res) => {
  const { date, name } = req.body;
  if (schedule[date]) {
    schedule[date] = schedule[date].filter(w => w !== name);
    if (schedule[date].length === 0) delete schedule[date];
  }
  saveData();
  res.redirect("/schedule");
});

app.post("/edit-schedule", (req, res) => {
  const { date } = req.body;
  const selected = Array.isArray(req.body.selectedEmployees)
    ? req.body.selectedEmployees
    : req.body.selectedEmployees ? [req.body.selectedEmployees] : [];
  schedule[date] = selected;
  saveData();
  res.redirect("/schedule");
});

app.listen(PORT, () => console.log(`✅ Server running at http://localhost:${PORT}`));
