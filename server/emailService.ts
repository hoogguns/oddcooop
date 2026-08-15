import nodemailer from 'nodemailer';

let transporter: nodemailer.Transporter | null = null;
let cachedPass = '';
let cachedUser = '';

function getSmtpConfig() {
  let host = (process.env.SMTP_HOST || 'smtp.ionos.com').trim();
  // Auto-correct common typos in host name (e.g., smtp.ionon.com -> smtp.ionos.com)
  if (host.includes('ionon')) {
    host = host.replace('ionon', 'ionos');
  }
  const user = (process.env.SMTP_USER || 'Brandon.peterson@oddcoop.com').trim();
  return {
    host,
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    user,
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || `OddCoop <${user}>`
  };
}

export function resetTransporter(): void {
  transporter = null;
  cachedPass = '';
  cachedUser = '';
}

export function getTransporter(): nodemailer.Transporter | null {
  const config = getSmtpConfig();

  // If env vars changed or no transporter exists, re-create
  if (transporter && cachedPass === config.pass && cachedUser === config.user) {
    return transporter;
  }

  if (!config.pass) {
    transporter = null;
    return null;
  }

  cachedPass = config.pass;
  cachedUser = config.user;

  transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.port === 465, // true for 465, false for 587 / 25
    auth: {
      user: config.user,
      pass: config.pass,
    },
    tls: {
      rejectUnauthorized: false // Helps avoid SSL verification issues on standard node hosts
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000
  });

  return transporter;
}

export interface SendEmailOptions {
  to: string;
  subject: string;
  text?: string;
  html?: string;
  replyTo?: string;
}

/**
 * Sends transactional email via IONOS SMTP with graceful fallback
 */
export async function sendEmail(options: SendEmailOptions): Promise<{ success: boolean; messageId?: string; error?: string }> {
  const config = getSmtpConfig();

  try {
    const activeTransporter = getTransporter();

    if (!activeTransporter) {
      console.log(`[EMAIL DRY RUN - NO SMTP_PASS] To: ${options.to} | Subject: ${options.subject}`);
      return {
        success: false,
        error: 'SMTP Password (SMTP_PASS) not configured. Operating in dry-run mode.'
      };
    }

    const info = await activeTransporter.sendMail({
      from: config.from,
      to: options.to,
      subject: options.subject,
      text: options.text,
      html: options.html,
      replyTo: options.replyTo || config.user
    });

    console.log(`✅ Email sent successfully to ${options.to}. MessageId: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (error: any) {
    // Check if error is authentication failure (e.g., 535 / Invalid login)
    const isAuthError =
      error?.responseCode === 535 ||
      error?.code === 'EAUTH' ||
      (error?.message && error.message.toLowerCase().includes('invalid login'));

    if (isAuthError) {
      console.warn(`⚠️ IONOS SMTP Auth Failed (535 Invalid Login). Check SMTP_USER (${config.user}) and SMTP_PASS in environment variables.`);
      // Reset broken transporter so it doesn't stay permanently cached
      resetTransporter();
      console.log(`[EMAIL DRY RUN FALLBACK] To: ${options.to} | Subject: ${options.subject}`);
      return {
        success: false,
        error: 'SMTP Authentication failed: Invalid username or password. Please verify SMTP_PASS in Settings.'
      };
    }

    const isDnsError =
      error?.code === 'ENOTFOUND' ||
      error?.code === 'EDNS' ||
      error?.code === 'EAI_AGAIN' ||
      (error?.message && error.message.toLowerCase().includes('enotfound'));

    if (isDnsError) {
      console.warn(`⚠️ SMTP Host Name Lookup Failed for '${config.host}' (ENOTFOUND). Resetting SMTP transporter.`);
      resetTransporter();
      console.log(`[EMAIL DRY RUN FALLBACK] To: ${options.to} | Subject: ${options.subject}`);
      return {
        success: false,
        error: `SMTP Host '${config.host}' could not be resolved (ENOTFOUND). Please verify SMTP_HOST in Settings.`
      };
    }

    console.warn(`⚠️ Failed to dispatch email to ${options.to}:`, error.message || error);
    return { success: false, error: error.message || 'Failed to dispatch email' };
  }
}

/**
 * Verify SMTP connection setup
 */
export async function verifySmtpConnection(): Promise<{ success: boolean; message: string }> {
  const config = getSmtpConfig();
  if (!config.pass) {
    return {
      success: false,
      message: 'SMTP_PASS variable is empty. Please configure SMTP_PASS in AI Studio Settings.'
    };
  }

  try {
    const activeTransporter = getTransporter();
    if (!activeTransporter) {
      return { success: false, message: 'Failed to initialize SMTP transporter.' };
    }
    await activeTransporter.verify();
    return { success: true, message: `SMTP connection to ${config.host} successfully verified!` };
  } catch (error: any) {
    resetTransporter();
    return { success: false, message: `SMTP verification failed: ${error.message || 'Authentication error'}` };
  }
}

