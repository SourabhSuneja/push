// main.ts
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import webpush from "https://deno.land/x/web_push@v1.1.0/mod.ts";

// --- VAPID Key Configuration ---
// Deno Deploy reads these from your project's environment variables.
const VAPID_PUBLIC_KEY = Deno.env.get("VAPID_PUBLIC_KEY");
const VAPID_PRIVATE_KEY = Deno.env.get("VAPID_PRIVATE_KEY");

// Validate that VAPID keys are set
if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
  console.error(
    "FATAL: VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY environment variables must be set.",
  );
  // Deno.exit(1) is not recommended on Deploy, so we'll just let it fail on request.
} else {
  // Configure the web-push library with your VAPID details.
  webpush.setVapidDetails(
    "mailto:your-email@example.com", // This is required, but can be a placeholder email.
    VAPID_PUBLIC_KEY,
    VAPID_PRIVATE_KEY,
  );
  console.log("VAPID details configured successfully.");
}

// --- HTTP Server Logic ---
serve(async (req: Request) => {
  const url = new URL(req.url);

  // --- CORS Headers ---
  // Allows web pages from any origin to call this endpoint.
  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };

  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  // --- Main Endpoint Logic ---
  if (url.pathname === "/send-push" && req.method === "POST") {
    // Check if VAPID keys are missing
    if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
      return new Response(
        JSON.stringify({ error: "VAPID keys not configured on the server." }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }
    
    try {
      // Parse the incoming request body
      const { subscription, message } = await req.json();

      // Basic validation
      if (!subscription || !subscription.endpoint || !message) {
        return new Response(
          JSON.stringify({ error: "Invalid request body. 'subscription' and 'message' are required." }), {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          },
        );
      }

      // Construct the notification payload
      const payload = JSON.stringify({
        title: "Web Push Notification 🚀",
        body: message,
      });

      // Send the notification! 
      await webpush.sendNotification(subscription, payload);

      console.log("Push notification sent successfully!");

      // Return a success response
      return new Response(
        JSON.stringify({ success: true, message: "Push notification sent." }), {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );

    } catch (error) {
      console.error("Error sending push notification:", error);
      return new Response(
        JSON.stringify({ error: "Failed to send notification.", details: error.message }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }
  }

  // --- Default Route ---
  return new Response("Server is running. Send POST requests to /send-push.", {
    headers: corsHeaders,
  });
});
