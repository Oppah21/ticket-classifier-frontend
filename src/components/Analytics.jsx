import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { BarChart, Bar, PieChart, Pie, Cell, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { TrendingUp, Activity, Target, Zap } from 'lucide-react';

export default function Analytics() {
  const [stats, setStats] = useState({
    totalTickets: 0,
    avgConfidence: 0,
    avgResolutionTime: 0,
    autoClassifiedPercent: 0
  });
  const [categoryData, setCategoryData] = useState([]);
  const [priorityData, setPriorityData] = useState([]);
  const [timelineData, setTimelineData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAnalytics();
  }, []);

  async function loadAnalytics() {
    try {
      const { data: tickets, error } = await supabase
        .from('tickets')
        .select('*, ticket_categories(name, color)');

      if (error) throw error;

      const total = tickets.length;
      const totalConfidence = tickets.reduce((sum, t) => sum + (t.confidence_score || 0), 0);
      const avgConf = total > 0 ? totalConfidence / total : 0;

      const resolvedTickets = tickets.filter(t => t.resolved_at);
      let avgResTime = 0;
      if (resolvedTickets.length > 0) {
        const totalResTime = resolvedTickets.reduce((sum, t) => {
          const created = new Date(t.created_at);
          const resolved = new Date(t.resolved_at);
          return sum + (resolved - created);
        }, 0);
        avgResTime = Math.round(totalResTime / resolvedTickets.length / (1000 * 60));
      }

      const autoClassified = tickets.filter(t => t.classification_metadata?.auto_classified).length;
      const autoPercent = total > 0 ? (autoClassified / total) * 100 : 0;

      setStats({
        totalTickets: total,
        avgConfidence: Math.round(avgConf * 10) / 10,
        avgResolutionTime: avgResTime,
        autoClassifiedPercent: Math.round(autoPercent)
      });

      const categoryMap = {};
      tickets.forEach(ticket => {
        const name = ticket.ticket_categories?.name || 'Uncategorized';
        const color = ticket.ticket_categories?.color || '#6b7280';
        if (!categoryMap[name]) {
          categoryMap[name] = { name, count: 0, color };
        }
        categoryMap[name].count++;
      });
      setCategoryData(Object.values(categoryMap));

      const priorityMap = {
        urgent: { name: 'Urgent', count: 0, color: '#ef4444' },
        high: { name: 'High', count: 0, color: '#f97316' },
        medium: { name: 'Medium', count: 0, color: '#3b82f6' },
        low: { name: 'Low', count: 0, color: '#6b7280' }
      };
      tickets.forEach(ticket => {
        if (priorityMap[ticket.priority]) {
          priorityMap[ticket.priority].count++;
        }
      });
      setPriorityData(Object.values(priorityMap));

      const last7Days = [];
      for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        date.setHours(0, 0, 0, 0);
        const nextDate = new Date(date);
        nextDate.setDate(nextDate.getDate() + 1);

        const dayTickets = tickets.filter(t => {
          const created = new Date(t.created_at);
          return created >= date && created < nextDate;
        });

        last7Days.push({
          date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          tickets: dayTickets.length,
          resolved: dayTickets.filter(t => t.status === 'resolved' || t.status === 'closed').length
        });
      }
      setTimelineData(last7Days);
    } catch (error) {
      console.error('Error loading analytics:', error);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Avg Confidence</p>
              <p className="text-3xl font-bold text-blue-600 mt-2">{stats.avgConfidence}%</p>
            </div>
            <div className="p-3 bg-blue-50 rounded-lg">
              <Target className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Auto-Classified</p>
              <p className="text-3xl font-bold text-green-600 mt-2">{stats.autoClassifiedPercent}%</p>
            </div>
            <div className="p-3 bg-green-50 rounded-lg">
              <Zap className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Avg Resolution</p>
              <p className="text-3xl font-bold text-orange-600 mt-2">{stats.avgResolutionTime}m</p>
            </div>
            <div className="p-3 bg-orange-50 rounded-lg">
              <Activity className="w-6 h-6 text-orange-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Tickets</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">{stats.totalTickets}</p>
            </div>
            <div className="p-3 bg-gray-50 rounded-lg">
              <TrendingUp className="w-6 h-6 text-gray-600" />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Tickets by Category</h2>
          {categoryData.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No data available</p>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={categoryData}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  label={(entry) => `${entry.name}: ${entry.count}`}
                >
                  {categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Priority Distribution</h2>
          {priorityData.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No data available</p>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={priorityData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                  {priorityData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">7-Day Ticket Trend</h2>
        {timelineData.length === 0 ? (
          <p className="text-gray-500 text-center py-8">No data available</p>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={timelineData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="tickets" stroke="#3b82f6" strokeWidth={2} name="Created" />
              <Line type="monotone" dataKey="resolved" stroke="#10b981" strokeWidth={2} name="Resolved" />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
