import { app, pool } from './app.js';

const port = process.env.PORT || 3000;


app.listen(port, () => {
  console.log(`BulkPay backend running on port ${port}`);
});