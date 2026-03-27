export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    console.log("=== Incoming Request ===");
    console.log("Path:", url.pathname);
    console.log("Method:", request.method);

    const rawBody = await request.clone().text();
    console.log("Raw Body:", rawBody);

    // Accept POST to "/" or "/kofi"
    const validPaths = ["/", "/kofi"];
    if (!validPaths.includes(url.pathname)) {
      return new Response("Not found", { status: 404 });
    }

    if (request.method !== "POST") {
      return new Response("Only POST allowed", { status: 405 });
    }

    let data;

    // Ko-fi sends form-encoded data
    if (request.headers.get("content-type")?.includes("application/x-www-form-urlencoded")) {
      const form = new URLSearchParams(rawBody);
      const encoded = form.get("data");

      if (!encoded) {
        console.log("Missing 'data' field");
        return new Response("Bad Request", { status: 400 });
      }

      try {
        const decoded = decodeURIComponent(encoded);
        data = JSON.parse(decoded);
        console.log("Parsed JSON:", data);
      } catch (err) {
        console.log("Decode/parse error:", err);
        return new Response("Invalid JSON", { status: 400 });
      }
    } else {
      // Fallback for curl tests
      try {
        data = JSON.parse(rawBody);
      } catch (err) {
        return new Response("Invalid JSON", { status: 400 });
      }
    }

    // Handle Ko-fi test events
    if (data.test === true) {
      const testPayload = {
        text: `☕️ *Ko-fi Webhook Test*\n• This is a test event sent from Ko-fi\n• No donor data included`
      };

      await fetch(env.SLACK_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(testPayload)
      });

      return new Response("Test OK", { status: 200 });
    }

    // Verification
    const incomingToken = data.verification_token;
    const expectedToken = env.KOFI_VERIF_TOKEN;

    if (!incomingToken || incomingToken !== expectedToken) {
      console.log("Token mismatch");
      return new Response("Unauthorized", { status: 401 });
    }

    // Build Slack Block Kit message
    const blocks = [];

    // Header
    blocks.push({
      type: "header",
      text: {
        type: "plain_text",
        text: `☕ New Ko-fi ${data.type}`,
        emoji: true
      }
    });

    // Basic info
    blocks.push({
      type: "section",
      fields: [
        { type: "mrkdwn", text: `*Name:*\n${data.from_name}` },
        { type: "mrkdwn", text: `*Amount:*\n${data.amount} ${data.currency}` },
        { type: "mrkdwn", text: `*Email:*\n${data.email}` },
        { type: "mrkdwn", text: `*Public:*\n${data.is_public}` }
      ]
    });

    // Message (if any)
    if (data.message) {
      blocks.push({
        type: "section",
        text: { type: "mrkdwn", text: `*Message:*\n${data.message}` }
      });
    }

    // Subscription tier
    if (data.tier_name) {
      blocks.push({
        type: "section",
        text: { type: "mrkdwn", text: `*Subscription Tier:*\n${data.tier_name}` }
      });
    }

    // Shop items
    if (Array.isArray(data.shop_items) && data.shop_items.length > 0) {
      const itemsText = data.shop_items
        .map(i => `• *${i.variation_name}* × ${i.quantity}`)
        .join("\n");

      blocks.push({
        type: "section",
        text: { type: "mrkdwn", text: `*Shop Items:*\n${itemsText}` }
      });
    }

    // Shipping
    if (data.shipping) {
      const s = data.shipping;
      blocks.push({
        type: "section",
        text: {
          type: "mrkdwn",
          text:
            `*Shipping Address:*\n` +
            `${s.full_name}\n` +
            `${s.street_address}\n` +
            `${s.city}, ${s.state_or_province} ${s.postal_code}\n` +
            `${s.country} (${s.country_code})\n` +
            `Phone: ${s.telephone}`
        }
      });
    }

    // Discord info
    if (data.discord_username) {
      blocks.push({
        type: "section",
        fields: [
          { type: "mrkdwn", text: `*Discord:*\n${data.discord_username}` },
          { type: "mrkdwn", text: `*User ID:*\n${data.discord_userid}` }
        ]
      });
    }

    // Footer
    blocks.push({
      type: "context",
      elements: [
        { type: "mrkdwn", text: `Transaction ID: ${data.kofi_transaction_id}` },
        { type: "mrkdwn", text: `Timestamp: ${data.timestamp}` }
      ]
    });

    // Send to Slack
    const slackRes = await fetch(env.SLACK_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ blocks })
    });

    console.log("Slack response:", slackRes.status);

    return new Response("OK", { status: 200 });
  }
};
