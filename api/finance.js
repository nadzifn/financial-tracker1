import { createClient } from '@supabase/supabase-js';

const OWNER_ID = 'default';

function getSupabaseClient() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false }
  });
}

function mapTransactionFromDB(row) {
  const tx = {
    id: row.id,
    type: row.type,
    date: row.date,
    category: row.category,
    amount: Number(row.amount),
    notes: row.notes || ''
  };
  if (row.type === 'saving' && row.action) tx.action = row.action;
  if (row.goal_id) tx.goalId = row.goal_id;
  if (row.goal_title) tx.goalTitle = row.goal_title;
  return tx;
}

function mapTransactionToDB(tx) {
  return {
    id: String(tx.id),
    owner_id: OWNER_ID,
    type: tx.type,
    action: tx.action || 'deposit',
    date: tx.date,
    category: tx.category,
    amount: Number(tx.amount),
    notes: tx.notes || '',
    goal_id: tx.goalId || null,
    goal_title: tx.goalTitle || null
  };
}

function mapGoalFromDB(row) {
  return {
    id: row.id,
    title: row.title,
    icon: row.icon || '🎯',
    category: row.category || 'lainnya',
    targetAmount: Number(row.target_amount),
    allocatedAmount: Number(row.allocated_amount || 0),
    targetDate: row.target_date || null,
    notes: row.notes || '',
    status: row.status || 'in_progress',
    completedDate: row.completed_date || null
  };
}

function mapGoalToDB(goal) {
  return {
    id: String(goal.id),
    owner_id: OWNER_ID,
    title: goal.title,
    icon: goal.icon || '🎯',
    category: goal.category || 'lainnya',
    target_amount: Number(goal.targetAmount),
    allocated_amount: Number(goal.allocatedAmount || 0),
    target_date: goal.targetDate || null,
    notes: goal.notes || '',
    status: goal.status || 'in_progress',
    completed_date: goal.completedDate || null
  };
}

async function syncTransactions(supabase, transactions) {
  const rows = (transactions || []).map(mapTransactionToDB);
  const { error: delError } = await supabase
    .from('transactions')
    .delete()
    .eq('owner_id', OWNER_ID);
  if (delError) throw delError;

  if (rows.length > 0) {
    const { error: insError } = await supabase
      .from('transactions')
      .upsert(rows, { onConflict: 'id' });
    if (insError) throw insError;
  }
}

async function syncSavingsGoals(supabase, savingsGoals) {
  const rows = (savingsGoals || []).map(mapGoalToDB);
  const { error: delError } = await supabase
    .from('savings_goals')
    .delete()
    .eq('owner_id', OWNER_ID);
  if (delError) throw delError;

  if (rows.length > 0) {
    const { error: insError } = await supabase
      .from('savings_goals')
      .upsert(rows, { onConflict: 'id' });
    if (insError) throw insError;
  }
}

async function syncInitialBalances(supabase, initialBalances) {
  const payload = {
    owner_id: OWNER_ID,
    tabungan: Number(initialBalances?.tabungan || 0),
    uang_darurat: Number(initialBalances?.uang_darurat || 0),
    updated_at: new Date().toISOString()
  };
  const { error } = await supabase
    .from('initial_balances')
    .upsert(payload, { onConflict: 'owner_id' });
  if (error) throw error;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
  res.setHeader('Pragma', 'no-cache');

  const supabase = getSupabaseClient();
  if (!supabase) {
    return res.status(200).json({
      configured: false,
      message: 'Supabase environment variables are not configured yet.'
    });
  }

  try {
    if (req.method === 'GET') {
      const [txRes, goalsRes, balRes] = await Promise.all([
        supabase.from('transactions').select('*').eq('owner_id', OWNER_ID).order('date', { ascending: false }),
        supabase.from('savings_goals').select('*').eq('owner_id', OWNER_ID).order('created_at', { ascending: true }),
        supabase.from('initial_balances').select('tabungan, uang_darurat').eq('owner_id', OWNER_ID).maybeSingle()
      ]);

      if (txRes.error) throw txRes.error;
      if (goalsRes.error) throw goalsRes.error;
      if (balRes.error) throw balRes.error;

      const transactions = (txRes.data || []).map(mapTransactionFromDB);
      const savingsGoals = (goalsRes.data || []).map(mapGoalFromDB);
      const initialBalances = balRes.data
        ? {
            tabungan: Number(balRes.data.tabungan || 0),
            uang_darurat: Number(balRes.data.uang_darurat || 0)
          }
        : null;

      const hasData = transactions.length > 0 || savingsGoals.length > 0 || initialBalances !== null;

      return res.status(200).json({
        configured: true,
        hasData,
        transactions,
        savingsGoals,
        initialBalances: initialBalances || { tabungan: 0, uang_darurat: 0 }
      });
    }

    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
      const syncType = body.type || 'all';

      if (syncType === 'transactions' || syncType === 'all') {
        await syncTransactions(supabase, body.transactions);
      }
      if (syncType === 'savings_goals' || syncType === 'all') {
        await syncSavingsGoals(supabase, body.savingsGoals);
      }
      if (syncType === 'initial_balances' || syncType === 'all') {
        await syncInitialBalances(supabase, body.initialBalances);
      }

      return res.status(200).json({ configured: true, ok: true });
    }

    res.setHeader('Allow', ['GET', 'POST']);
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('Supabase sync error:', err);
    return res.status(500).json({
      configured: true,
      error: err.message || 'Internal server error'
    });
  }
}
