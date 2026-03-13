import express, { Request, Response } from 'express';
import path from "path";

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.use("/files", express.static(path.join(process.cwd(), "files"), {
  // set cache-control so edges know TTL from origin (optional)
  setHeaders: (res, filePath) => {
    res.setHeader("Cache-Control", "public, max-age=3600"); // 1 hour
  }
}));


app.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`Origin Server started on port ${PORT}`);
});
