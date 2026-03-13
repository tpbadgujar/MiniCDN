import express, { Request, Response } from 'express';
import crypto from "crypto";
import path from 'path';
import fs from "fs";
import axios from "axios";

const app = express();
const PORT = process.env.PORT || 3001;
const CACHE_DIR = process.env.CACHE_DIR || path.join(process.cwd(), "cache");
const ORIGIN = process.env.ORIGIN_URL || "http://origin:3000";
app.use(express.json());

const metrics = {
  requests: 0,
  hits: 0,
  misses: 0,    
};

const cacheForPath = async (urlPath: string): Promise<string> => {
    const hash = crypto.createHash("sha256").update(urlPath).digest("hex");
    return path.join(CACHE_DIR, hash + ".cache");
}

const metaPathFor = async (cachePath: string) => {
    return cachePath + ".meta.json";
}

fs.mkdirSync(CACHE_DIR, { recursive: true });

app.get("*", async (req: Request, res: Response) => {
  metrics.requests++;
const targetPath = req.path; // Get file path
const cachePath = await cacheForPath(targetPath);
const metaPath = await metaPathFor(cachePath);

// check if cached file is exiting or not 
if(fs.existsSync(cachePath) && fs.existsSync(metaPath)) {
    try {
        const meta = JSON.parse(fs.readFileSync(metaPath, "utf-8"));
        const age = (Date.now() - meta.timestamp) / 1000; // age in seconds

        if(age < meta.ttl) {
            //hit the cache 
            metrics.hits++;
             res.setHeader("X-Cache", "HIT");
            if (meta.headers) {

                Object.entries(meta.headers).forEach(([k, v]: [any, any]) => res.setHeader(k, v));
            }
          return   res.sendFile(cachePath);
        }
        
    } catch (error : any) {
        // corrupt meta -> fall through to fetch c
        console.warn("Failed to read meta, refetch:", error.message);
    }

    // Cache Missed Logic 

    metrics.misses++;
    res.setHeader('X-Cache', 'MISS');

    try {
        const oroginUrl = ORIGIN + targetPath;
        const originRes = await axios.get(oroginUrl, { responseType: "stream" });

        //save to cache
        fs.mkdirSync(path.dirname(cachePath), { recursive: true }); // ensure path is created or exist
        const saveFile = fs.createWriteStream(cachePath);
        originRes

        
    } catch (error: any) {
        
    }
}
   
});
app.get('/', (req: Request, res: Response) => {
  res.json({ message: 'Edge Server is running' });
});

app.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`Edge Server started on port ${PORT}`);
});
