const app = require("./app");
const { migrate, ensureTrips } = require("./db/schema");
const PORT = process.env.PORT || 4001;
migrate().then(() => ensureTrips()).then(() => app.listen(PORT, () => console.log(`API on http://localhost:${PORT}`)));
