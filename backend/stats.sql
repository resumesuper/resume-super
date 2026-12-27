CREATE TABLE IF NOT EXISTS daily (
  day TEXT PRIMARY KEY,
  visits INTEGER NOT NULL,
  browsers INTEGER NOT NULL,
  new_browsers INTEGER NOT NULL,
  editor_opens INTEGER NOT NULL,
  exports INTEGER NOT NULL
) WITHOUT ROWID;

CREATE VIEW IF NOT EXISTS overview AS
WITH periods(label, start_day, end_day) AS (
  VALUES ('Today', date('now'), date('now')),
         ('Yesterday', date('now','-1 day'), date('now','-1 day')),
         ('Last 7 days', date('now','-6 days'), date('now')),
         ('Last 30 days', date('now','-29 days'), date('now')),
         ('All time', '0000-01-01', date('now'))
)
SELECT label AS period, coalesce(sum(visits),0) AS visits,
       CASE WHEN start_day = end_day THEN coalesce(sum(browsers),0) END AS daily_browsers,
       coalesce(sum(new_browsers),0) AS new_browsers,
       coalesce(sum(editor_opens),0) AS editor_opens, coalesce(sum(exports),0) AS exports
FROM periods LEFT JOIN daily ON day BETWEEN start_day AND end_day
GROUP BY label, start_day, end_day ORDER BY start_day DESC, end_day DESC;
