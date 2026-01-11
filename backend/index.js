const axios = require("axios");
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const db = require("./db");

const app = express();
app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.send("Job Scheduler API running");
});

// 1. Create Job
// app.post("/jobs", (req, res) => {
//   const { taskName, payload, priority } = req.body;

//   if (!taskName || !priority) {
//     return res.status(400).json({ error: "taskName and priority are required" });
//   }

//   const sql =
//     "INSERT INTO jobs (taskName, payload, priority, status) VALUES (?, ?, ?, 'pending')";

//   db.query(sql, [taskName, JSON.stringify(payload || {}), priority], (err, result) => {
//     if (err) {
//       console.error(err);
//       return res.status(500).json({ error: "DB error" });
//     }

//     res.json({
//       id: result.insertId,
//       taskName,
//       payload,
//       priority,
//       status: "pending",
//     });
//   });
// });
// 1. Create Job
app.post("/jobs", (req, res) => {
  const { taskName, payload, priority } = req.body;

  if (!taskName || !priority) {
    return res.status(400).json({ error: "taskName and priority are required" });
  }

  const sql =
    "INSERT INTO jobs (taskName, payload, priority, status) VALUES (?, ?, ?, 'pending')";

  db.query(sql, [taskName, JSON.stringify(payload || {}), priority], (err, result) => {
    if (err) {
      console.log("MYSQL ERROR 👉", err.message);
      return res.status(500).json({ error: err.message });
    }

    res.json({
      id: result.insertId,
      taskName,
      payload,
      priority,
      status: "pending",
    });
  });
});


// 2. List Jobs
app.get("/jobs", (req, res) => {
  db.query("SELECT * FROM jobs ORDER BY createdAt DESC", (err, rows) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: "DB error" });
    }
    res.json(rows);
  });
});

// 3. Job Detail
app.get("/jobs/:id", (req, res) => {
  const { id } = req.params;

  db.query("SELECT * FROM jobs WHERE id = ?", [id], (err, rows) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: "DB error" });
    }

    if (rows.length === 0) {
      return res.status(404).json({ error: "Job not found" });
    }

    res.json(rows[0]);
  });
});

const PORT = process.env.PORT || 4000;
// 4. Run Job (simulate background processing)
// app.post("/run-job/:id", (req, res) => {
//   const { id } = req.params;

//   // Step 1: mark as running
//   db.query(
//     "UPDATE jobs SET status = 'running' WHERE id = ?",
//     [id],
//     (err, result) => {
//       if (err) {
//         console.error(err);
//         return res.status(500).json({ error: "DB error" });
//       }

//       if (result.affectedRows === 0) {
//         return res.status(404).json({ error: "Job not found" });
//       }

//       // Step 2: simulate processing
//       setTimeout(() => {
//         // Step 3: mark as completed
//         db.query(
//           "UPDATE jobs SET status = 'completed' WHERE id = ?",
//           [id],
//           (err2) => {
//             if (err2) {
//               console.error(err2);
//               return;
//             }

//             console.log(`Job ${id} completed`);
//           }
//         );
//       }, 3000);

//       // Respond immediately
//       res.json({ message: "Job started", jobId: id });
//     }
//   );
// });
// app.post("/run-job/:id", (req, res) => {
//   const { id } = req.params;

//   // Step 1: mark as running
//   db.query(
//     "UPDATE jobs SET status = 'running' WHERE id = ?",
//     [id],
//     (err, result) => {
//       if (err) {
//         console.error(err);
//         return res.status(500).json({ error: "DB error" });
//       }

//       if (result.affectedRows === 0) {
//         return res.status(404).json({ error: "Job not found" });
//       }

//       // Step 2: simulate processing
//       setTimeout(() => {
//         // Step 3: mark as completed
//         db.query(
//           "UPDATE jobs SET status = 'completed' WHERE id = ?",
//           [id],
//           (err2) => {
//             if (err2) {
//               console.error(err2);
//               return;
//             }

//             console.log(`Job ${id} completed`);
//           }
//         );
//       }, 3000);

//       // Respond immediately
//       res.json({ message: "Job started", jobId: id });
//     }
//   );
// });
// app.listen(PORT, () => {
//   console.log(`Server running on port ${PORT}`);
// });
// 4. Run Job (simulate background processing)
app.post("/run-job/:id", (req, res) => {
  const { id } = req.params;

  db.query(
    "UPDATE jobs SET status = 'running' WHERE id = ?",
    [id],
    (err, result) => {
      if (err) return res.status(500).json({ error: "DB error" });
      if (result.affectedRows === 0)
        return res.status(404).json({ error: "Job not found" });

      setTimeout(() => {
        db.query(
          "UPDATE jobs SET status = 'completed' WHERE id = ?",
          [id],
          (err2) => {
            if (err2) return console.error(err2);

            db.query("SELECT * FROM jobs WHERE id = ?", [id], async (e, rows) => {
              if (e || rows.length === 0) return;

              const job = rows[0];

              const webhookPayload = {
                jobId: job.id,
                taskName: job.taskName,
                priority: job.priority,
                payload: job.payload,
                completedAt: new Date().toISOString(),
              };

              try {
                const response = await axios.post(
                  "https://webhook.site/958ba607-d0b2-4086-8574-04ee64bdb261",
                  webhookPayload
                );
                console.log("Webhook sent:", response.status);
              } catch (err) {
                console.error("Webhook failed:", err.message);
              }
            });
          }
        );
      }, 3000);

      res.json({ message: "Job started", jobId: id });
    }
  );
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
