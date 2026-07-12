import crypto from 'crypto';
import { createClient } from '@supabase/supabase-js';

// Initialize Supabase with the admin Service Role Key to bypass Row-Level Security (RLS)
const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

export async function handler(event, context) {
  // Only allow POST requests
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: 'Method Not Allowed' })
    };
  }

  const secret = process.env.LEMON_SQUEEZY_WEBHOOK_SECRET;
  const signature = event.headers['x-signature'];

  if (!secret || !signature) {
    console.error('Webhook verification configuration missing.');
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Server configuration error' })
    };
  }

  // ── Verify Lemon Squeezy Webhook Signature ──────────────────
  try {
    const hmac = crypto.createHmac('sha256', secret);
    const digest = hmac.update(event.body).digest('hex');

    const digestBuffer = Buffer.from(digest, 'hex');
    const signatureBuffer = Buffer.from(signature, 'hex');

    if (
      digestBuffer.length !== signatureBuffer.length ||
      !crypto.timingSafeEqual(digestBuffer, signatureBuffer)
    ) {
      console.warn('Webhook verification failed: Invalid signature.');
      return {
        statusCode: 401,
        body: JSON.stringify({ error: 'Invalid signature' })
      };
    }
  } catch (err) {
    console.error('Signature verification error:', err);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Signature verification failed' })
    };
  }

  // ── Parse Event Payload ─────────────────────────────────────
  let payload;
  try {
    payload = JSON.parse(event.body);
  } catch (err) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: 'Invalid JSON payload' })
    };
  }

  const eventName = payload.meta?.event_name;
  const customData = payload.meta?.custom_data;
  const userId = customData?.user_id;

  console.log(`Received Lemon Squeezy event: ${eventName} for user: ${userId}`);

  if (!userId) {
    console.warn('Skipping event: custom_data.user_id is missing.');
    return {
      statusCode: 200,
      body: JSON.stringify({ message: 'Skipped: user_id missing' })
    };
  }

  const data = payload.data;
  const subscriptionId = data?.id;
  const customerId = data?.attributes?.customer_id;
  
  // Read status from payload (defaults to active for one-time order payments)
  let status = data?.attributes?.status || 'active';

  // Handle cancelled state explicitly
  if (eventName === 'subscription_cancelled') {
    status = 'cancelled';
  }

  // ── Update Database ─────────────────────────────────────────
  try {
    const { error } = await supabase
      .from('user_subscriptions')
      .upsert({
        user_id: userId,
        status: status,
        lemon_squeezy_customer_id: customerId ? String(customerId) : null,
        lemon_squeezy_subscription_id: subscriptionId ? String(subscriptionId) : null,
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'user_id'
      });

    if (error) {
      throw error;
    }

    console.log(`Successfully updated subscription for user ${userId} to status: ${status}`);

    return {
      statusCode: 200,
      body: JSON.stringify({ success: true, message: `Status updated to ${status}` })
    };
  } catch (err) {
    console.error('Database write error during webhook processing:', err);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Failed to update user subscription status in database' })
    };
  }
}
