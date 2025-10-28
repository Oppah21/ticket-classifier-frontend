import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { classifyTicket, extractTags } from '../lib/classifier';
import { Send, Sparkles } from 'lucide-react';

export default function TicketForm({ onSuccess }) {
  const [formData, setFormData] = useState({
    customerName: '',
    customerEmail: '',
    subject: '',
    description: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [preview, setPreview] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));

    if ((name === 'subject' || name === 'description') && formData.subject && formData.description) {
      const classification = classifyTicket(
        name === 'subject' ? value : formData.subject,
        name === 'description' ? value : formData.description
      );
      setPreview(classification);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const classification = classifyTicket(formData.subject, formData.description);
      const tags = extractTags(formData.subject, formData.description);

      const { data: category } = await supabase
        .from('ticket_categories')
        .select('id')
        .eq('name', classification.category)
        .maybeSingle();

      const { data: ticketNumberData } = await supabase
        .rpc('generate_ticket_number');

      const { data: ticket, error: ticketError } = await supabase
        .from('tickets')
        .insert({
          ticket_number: ticketNumberData,
          customer_name: formData.customerName,
          customer_email: formData.customerEmail,
          subject: formData.subject,
          description: formData.description,
          category_id: category?.id,
          priority: classification.priority,
          confidence_score: classification.confidence,
          classification_metadata: {
            scores: classification.scores,
            auto_classified: true
          }
        })
        .select()
        .single();

      if (ticketError) throw ticketError;

      if (tags.length > 0) {
        for (const tagName of tags) {
          let { data: tag } = await supabase
            .from('ticket_tags')
            .select('id')
            .eq('name', tagName)
            .maybeSingle();

          if (!tag) {
            const { data: newTag } = await supabase
              .from('ticket_tags')
              .insert({ name: tagName })
              .select()
              .single();
            tag = newTag;
          }

          if (tag) {
            await supabase
              .from('ticket_tag_relations')
              .insert({ ticket_id: ticket.id, tag_id: tag.id });

            await supabase
              .from('ticket_tags')
              .update({ usage_count: supabase.sql`usage_count + 1` })
              .eq('id', tag.id);
          }
        }
      }

      setFormData({
        customerName: '',
        customerEmail: '',
        subject: '',
        description: ''
      });
      setPreview(null);

      if (onSuccess) {
        onSuccess(ticket);
      }
    } catch (error) {
      console.error('Error submitting ticket:', error);
      alert('Failed to submit ticket. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const isValid = formData.customerName && formData.customerEmail && formData.subject && formData.description;

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 md:p-8">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-gray-900">Submit a Support Ticket</h2>
          <p className="text-gray-600 mt-2">Our AI will automatically classify and prioritize your request</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="customerName" className="block text-sm font-medium text-gray-700 mb-2">
                Your Name
              </label>
              <input
                type="text"
                id="customerName"
                name="customerName"
                value={formData.customerName}
                onChange={handleChange}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                placeholder="John Doe"
              />
            </div>

            <div>
              <label htmlFor="customerEmail" className="block text-sm font-medium text-gray-700 mb-2">
                Email Address
              </label>
              <input
                type="email"
                id="customerEmail"
                name="customerEmail"
                value={formData.customerEmail}
                onChange={handleChange}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                placeholder="john@example.com"
              />
            </div>
          </div>

          <div>
            <label htmlFor="subject" className="block text-sm font-medium text-gray-700 mb-2">
              Subject
            </label>
            <input
              type="text"
              id="subject"
              name="subject"
              value={formData.subject}
              onChange={handleChange}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              placeholder="Brief description of your issue"
            />
          </div>

          <div>
            <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
              Description
            </label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              required
              rows={6}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none"
              placeholder="Please provide detailed information about your issue..."
            />
          </div>

          {preview && (
            <div className="bg-gradient-to-r from-blue-50 to-green-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="w-5 h-5 text-blue-600" />
                <h3 className="font-semibold text-gray-900">AI Classification Preview</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Category</p>
                  <p className="font-semibold text-gray-900">{preview.category}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">Priority</p>
                  <p className="font-semibold text-gray-900 capitalize">{preview.priority}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">Confidence</p>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-green-600 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${preview.confidence}%` }}
                      ></div>
                    </div>
                    <span className="text-sm font-semibold text-gray-900">{preview.confidence}%</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={!isValid || submitting}
            className="w-full bg-blue-600 text-white py-3 px-6 rounded-lg font-medium hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
          >
            {submitting ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                Submitting...
              </>
            ) : (
              <>
                <Send className="w-5 h-5" />
                Submit Ticket
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
