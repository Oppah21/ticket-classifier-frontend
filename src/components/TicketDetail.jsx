import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { ArrowLeft, Calendar, User, Mail, Tag, TrendingUp, Clock } from 'lucide-react';

export default function TicketDetail({ ticketId, onBack }) {
  const [ticket, setTicket] = useState(null);
  const [tags, setTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    loadTicket();
  }, [ticketId]);

  async function loadTicket() {
    try {
      const { data: ticketData, error: ticketError } = await supabase
        .from('tickets')
        .select('*, ticket_categories(name, color, description)')
        .eq('id', ticketId)
        .single();

      if (ticketError) throw ticketError;
      setTicket(ticketData);

      const { data: tagData } = await supabase
        .from('ticket_tag_relations')
        .select('ticket_tags(id, name)')
        .eq('ticket_id', ticketId);

      if (tagData) {
        setTags(tagData.map(t => t.ticket_tags));
      }
    } catch (error) {
      console.error('Error loading ticket:', error);
    } finally {
      setLoading(false);
    }
  }

  async function updateTicket(field, value) {
    setUpdating(true);
    try {
      const updates = { [field]: value };
      if (field === 'status' && value === 'resolved') {
        updates.resolved_at = new Date().toISOString();
      }

      const { error } = await supabase
        .from('tickets')
        .update(updates)
        .eq('id', ticketId);

      if (error) throw error;

      setTicket(prev => ({ ...prev, ...updates }));
    } catch (error) {
      console.error('Error updating ticket:', error);
      alert('Failed to update ticket');
    } finally {
      setUpdating(false);
    }
  }

  const getPriorityColor = (priority) => {
    const colors = {
      urgent: 'bg-red-100 text-red-800 border-red-200',
      high: 'bg-orange-100 text-orange-800 border-orange-200',
      medium: 'bg-blue-100 text-blue-800 border-blue-200',
      low: 'bg-gray-100 text-gray-800 border-gray-200'
    };
    return colors[priority] || colors.medium;
  };

  const getStatusColor = (status) => {
    const colors = {
      open: 'bg-blue-100 text-blue-800',
      in_progress: 'bg-yellow-100 text-yellow-800',
      resolved: 'bg-green-100 text-green-800',
      closed: 'bg-gray-100 text-gray-800'
    };
    return colors[status] || colors.open;
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString('en-US', {
      dateStyle: 'medium',
      timeStyle: 'short'
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Ticket not found</p>
        <button onClick={onBack} className="mt-4 text-blue-600 hover:text-blue-700">
          Go back
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
      >
        <ArrowLeft className="w-5 h-5" />
        Back to tickets
      </button>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 md:p-8">
        <div className="flex flex-col lg:flex-row justify-between gap-4 mb-6 pb-6 border-b border-gray-200">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="text-sm font-mono text-gray-500">{ticket.ticket_number}</span>
              <span
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: ticket.ticket_categories?.color || '#6b7280' }}
              ></span>
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">{ticket.subject}</h1>
          </div>

          <div className="flex flex-col gap-3">
            <select
              value={ticket.status}
              onChange={(e) => updateTicket('status', e.target.value)}
              disabled={updating}
              className={`px-4 py-2 rounded-lg font-medium text-sm ${getStatusColor(ticket.status)} border-0 cursor-pointer`}
            >
              <option value="open">Open</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>

            <select
              value={ticket.priority}
              onChange={(e) => updateTicket('priority', e.target.value)}
              disabled={updating}
              className={`px-4 py-2 rounded-lg font-medium text-sm border cursor-pointer ${getPriorityColor(ticket.priority)}`}
            >
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <div className="lg:col-span-2 space-y-6">
            <div>
              <h2 className="text-lg font-semibold text-gray-900 mb-3">Description</h2>
              <p className="text-gray-700 whitespace-pre-wrap leading-relaxed">{ticket.description}</p>
            </div>

            {ticket.classification_metadata?.scores && (
              <div className="bg-gradient-to-r from-blue-50 to-green-50 border border-blue-200 rounded-lg p-6">
                <div className="flex items-center gap-2 mb-4">
                  <TrendingUp className="w-5 h-5 text-blue-600" />
                  <h3 className="font-semibold text-gray-900">Classification Analysis</h3>
                </div>
                <div className="space-y-3">
                  {Object.entries(ticket.classification_metadata.scores)
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 5)
                    .map(([category, score]) => (
                      <div key={category}>
                        <div className="flex justify-between text-sm mb-1">
                          <span className="font-medium text-gray-700">{category}</span>
                          <span className="text-gray-600">{score} matches</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                            style={{
                              width: `${Math.min(100, (score / Math.max(...Object.values(ticket.classification_metadata.scores))) * 100)}%`
                            }}
                          ></div>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-6">
            <div className="bg-gray-50 rounded-lg p-4 space-y-4">
              <h3 className="font-semibold text-gray-900">Ticket Information</h3>

              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <User className="w-5 h-5 text-gray-400 mt-0.5" />
                  <div>
                    <p className="text-sm text-gray-600">Customer</p>
                    <p className="font-medium text-gray-900">{ticket.customer_name}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Mail className="w-5 h-5 text-gray-400 mt-0.5" />
                  <div>
                    <p className="text-sm text-gray-600">Email</p>
                    <p className="font-medium text-gray-900 break-all">{ticket.customer_email}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Calendar className="w-5 h-5 text-gray-400 mt-0.5" />
                  <div>
                    <p className="text-sm text-gray-600">Created</p>
                    <p className="font-medium text-gray-900">{formatDate(ticket.created_at)}</p>
                  </div>
                </div>

                {ticket.resolved_at && (
                  <div className="flex items-start gap-3">
                    <Clock className="w-5 h-5 text-gray-400 mt-0.5" />
                    <div>
                      <p className="text-sm text-gray-600">Resolved</p>
                      <p className="font-medium text-gray-900">{formatDate(ticket.resolved_at)}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="bg-gray-50 rounded-lg p-4">
              <h3 className="font-semibold text-gray-900 mb-3">Category</h3>
              <div className="flex items-center gap-2 mb-2">
                <span
                  className="w-4 h-4 rounded-full"
                  style={{ backgroundColor: ticket.ticket_categories?.color || '#6b7280' }}
                ></span>
                <span className="font-medium text-gray-900">{ticket.ticket_categories?.name || 'Uncategorized'}</span>
              </div>
              {ticket.ticket_categories?.description && (
                <p className="text-sm text-gray-600 mt-2">{ticket.ticket_categories.description}</p>
              )}
              {ticket.confidence_score > 0 && (
                <div className="mt-4">
                  <p className="text-sm text-gray-600 mb-2">Confidence Score</p>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-green-600 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${ticket.confidence_score}%` }}
                      ></div>
                    </div>
                    <span className="text-sm font-semibold text-gray-900">{ticket.confidence_score}%</span>
                  </div>
                </div>
              )}
            </div>

            {tags.length > 0 && (
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Tag className="w-5 h-5 text-gray-600" />
                  <h3 className="font-semibold text-gray-900">Tags</h3>
                </div>
                <div className="flex flex-wrap gap-2">
                  {tags.map(tag => (
                    <span
                      key={tag.id}
                      className="px-3 py-1 bg-white border border-gray-300 rounded-full text-sm font-medium text-gray-700"
                    >
                      {tag.name}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
