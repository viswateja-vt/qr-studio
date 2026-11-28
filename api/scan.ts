
import { createClient } from '@supabase/supabase-js';

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const supabaseUrl =
      process.env.VITE_SUPABASE_URL ||
      process.env.SUPABASE_URL;

    const supabaseKey =
      process.env.VITE_SUPABASE_ANON_KEY ||
      process.env.SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseKey) {
      return res.status(500).json({
        error: 'Supabase environment variables are missing.',
      });
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    const decodeHeader = (value: string | undefined) => {
      if (!value) return null;
      try {
        return decodeURIComponent(value);
      } catch {
        return value;
      }
    };

    const country = decodeHeader(
      req.headers['x-vercel-ip-country']
    );

    const city = decodeHeader(
      req.headers['x-vercel-ip-city']
    );

    const { id, device, browser, user_agent } = req.body || {};

    if (!id) {
      return res.status(400).json({ error: 'QR ID is required.' });
    }

    const { data, error } = await supabase.rpc(
      'process_qr_scan',
      {
        p_qr_code_id: id,
        p_device: device || 'Unknown',
        p_browser: browser || 'Unknown',
        p_user_agent: user_agent || null,
        p_country: country,
        p_city: city,
      }
    );

    if (error) {
      console.error('QR scan error:', error);
      return res.status(500).json({ error: error.message });
    }

    if (!data) {
      return res.status(404).json({
        error: 'QR code or destination not found.',
      });
    }

    return res.status(200).json({
      destination: data,
      country,
      city,
    });
  } catch (error) {
    console.error('Scan API error:', error);
    return res.status(500).json({
      error: 'Unable to process QR scan.',
    });
  }
}
