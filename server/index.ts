import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  try {
    const server = await registerRoutes(app);

    app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
      const status = err.status || err.statusCode || 500;
      const message = err.message || "Internal Server Error";

      log(`Error: ${message} (Status: ${status})`);
      res.status(status).json({ message });
      // Don't throw the error to prevent server crash
    });

    // importantly only setup vite in development and after
    // setting up all the other routes so the catch-all route
    // doesn't interfere with the other routes
    if (app.get("env") === "development") {
      try {
        await setupVite(app, server);
        log("Development server setup completed");
      } catch (error) {
        log(`Failed to setup development server: ${error}`);
        throw error;
      }
    } else {
      try {
        serveStatic(app);
        log("Production static file serving setup completed");
      } catch (error) {
        log(`Failed to setup static file serving: ${error}`);
        
        // Add fallback route for production if static serving fails
        app.use("*", (_req, res) => {
          res.status(503).json({ 
            error: "Service Unavailable", 
            message: "Application is starting up. Please try again in a few moments." 
          });
        });
        
        log("Fallback error handler configured");
      }
    }

    // ALWAYS serve the app on the port specified in the environment variable PORT
    // Other ports are firewalled. Default to 5000 if not specified.
    // this serves both the API and the client.
    // It is the only port that is not firewalled.
    const port = parseInt(process.env.PORT || '5000', 10);
    
    server.listen({
      port,
      host: "0.0.0.0",
      reusePort: true,
    }, () => {
      log(`serving on port ${port}`);
    });
    
  } catch (error) {
    log(`Critical error during server initialization: ${error}`);
    
    // Try to start a minimal server as fallback
    try {
      const port = parseInt(process.env.PORT || '5000', 10);
      
      // Add a basic health check endpoint
      app.get('/health', (_req, res) => {
        res.status(200).json({ status: 'Server is running but in recovery mode' });
      });
      
      // Add fallback for all other routes
      app.use('*', (_req, res) => {
        res.status(503).json({ 
          error: 'Service Unavailable', 
          message: 'Server is in recovery mode. Please try again later.' 
        });
      });
      
      app.listen(port, '0.0.0.0', () => {
        log(`Fallback server running on port ${port}`);
      });
      
    } catch (fallbackError) {
      log(`Failed to start fallback server: ${fallbackError}`);
      process.exit(1);
    }
  }
})();
