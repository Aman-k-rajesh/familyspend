import { createClient } from '@supabase/supabase-js';
import { format, startOfMonth, endOfMonth } from 'date-fns';

const supabaseUrl = "https://xnupskeqhfhxbuykmcdr.supabase.co";
const supabaseAnonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhudXBza2VxaGZoeGJ1eWttY2RyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU0NTcwNTMsImV4cCI6MjA5MTAzMzA1M30.f7VkOQkQfy9l_14FhE3SfgjY9gKFBArVyPTP5nUitgk";

const supabase = createClient(supabaseUrl, supabaseAnonKey);

const now = new Date();
const monthStart = startOfMonth(now);
const monthEnd = endOfMonth(now);

async function testDashboardQueries() {
  console.log("Checking Dashboard Queries...");
  try {
    const promises = [
      supabase.from('members').select('*'),
      supabase.from('expenses').select('*, members(name,avatar_color)')
        .gte('date', format(monthStart, 'yyyy-MM-dd'))
        .lte('date', format(monthEnd, 'yyyy-MM-dd'))
        .order('date', { ascending: false }),
      supabase.from('wallet_topups').select('*')
        .gte('date', format(monthStart, 'yyyy-MM-dd'))
        .lte('date', format(monthEnd, 'yyyy-MM-dd')),
      supabase.from('budgets').select('*').eq('month', now.getMonth() + 1).eq('year', now.getFullYear()).single(),
    ];

    const results = await Promise.all(promises);
    
    console.log("Result 0 (members):", JSON.stringify(results[0].error));
    console.log("Result 1 (expenses):", JSON.stringify(results[1].error));
    console.log("Result 2 (wallet_topups):", JSON.stringify(results[2].error));
    console.log("Result 3 (budgets):", JSON.stringify(results[3].error));
    console.log("Result 3 (budgets) data:", JSON.stringify(results[3].data));
    
  } catch (err) {
    console.error("An exception occurred while connecting:", err);
  }
}

testDashboardQueries();
