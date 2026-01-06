const supabase = require('../config/supabase');
const storageService = require('../services/storage.service');

class DocumentController {
  /**
   * Get all documents with optional filtering
   */
  async getAllDocuments(req, res) {
    try {
      const { course_id, page = 1, limit = 20 } = req.query;
      const offset = (page - 1) * limit;

      let query = supabase
        .from('documents')
        .select('*, courses(id, name, slug)', { count: 'exact' })
        .eq('is_active', true);

      if (course_id) {
        query = query.eq('course_id', course_id);
      }

      const { data, error, count } = await query
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);

      if (error) {
        console.error('Get documents error:', error);
        return res.status(500).json({ error: 'Failed to fetch documents' });
      }

      res.json({
        success: true,
        data,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: count,
          pages: Math.ceil(count / limit)
        }
      });
    } catch (error) {
      console.error('Get documents error:', error);
      res.status(500).json({ error: 'Failed to fetch documents' });
    }
  }

  /**
   * Get documents by course slug
   */
  async getDocumentsByCourse(req, res) {
    try {
      const { slug } = req.params;
      const userId = req.user?.id;

      // Get course
      const { data: course, error: courseError } = await supabase
        .from('courses')
        .select('id, name, slug')
        .eq('slug', slug)
        .eq('is_active', true)
        .single();

      if (courseError || !course) {
        return res.status(404).json({ error: 'Course not found' });
      }

      // Get documents
      const { data: documents, error: docError } = await supabase
        .from('documents')
        .select('*')
        .eq('course_id', course.id)
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      if (docError) {
        console.error('Get documents error:', docError);
        return res.status(500).json({ error: 'Failed to fetch documents' });
      }

      // If user is authenticated, check purchases
      let purchasedIds = [];
      if (userId) {
        const { data: purchases } = await supabase
          .from('purchases')
          .select('content_id')
          .eq('user_id', userId)
          .eq('content_type', 'DOCUMENT')
          .eq('payment_status', 'completed');

        if (purchases) {
          purchasedIds = purchases.map(p => p.content_id);
        }
      }

      // Add purchased flag to each document
      const documentsWithPurchaseInfo = documents.map(doc => ({
        ...doc,
        is_purchased: purchasedIds.includes(doc.id),
        storage_path: undefined // Don't expose storage path to client
      }));

      res.json({
        success: true,
        data: {
          course,
          documents: documentsWithPurchaseInfo
        }
      });
    } catch (error) {
      console.error('Get documents by course error:', error);
      res.status(500).json({ error: 'Failed to fetch documents' });
    }
  }

  /**
   * Get document by ID
   */
  async getDocumentById(req, res) {
    try {
      const { id } = req.params;
      const userId = req.user?.id;

      const { data: document, error } = await supabase
        .from('documents')
        .select('*, courses(id, name, slug)')
        .eq('id', id)
        .eq('is_active', true)
        .single();

      if (error || !document) {
        return res.status(404).json({ error: 'Document not found' });
      }

      // Check if user purchased
      let isPurchased = false;
      if (userId) {
        const { data: purchase } = await supabase
          .from('purchases')
          .select('id')
          .eq('user_id', userId)
          .eq('content_id', id)
          .eq('content_type', 'DOCUMENT')
          .eq('payment_status', 'completed')
          .single();

        isPurchased = !!purchase;
      }

      res.json({
        success: true,
        data: {
          ...document,
          is_purchased: isPurchased,
          storage_path: undefined // Don't expose storage path
        }
      });
    } catch (error) {
      console.error('Get document error:', error);
      res.status(500).json({ error: 'Failed to fetch document' });
    }
  }

  /**
   * Get document access URL (requires purchase or admin)
   */
  async getDocumentAccessUrl(req, res) {
    try {
      const { id } = req.params;
      const userId = req.user.id;
      const userRole = req.user.role;

      // Get document
      const { data: document, error: docError } = await supabase
        .from('documents')
        .select('*')
        .eq('id', id)
        .eq('is_active', true)
        .single();

      if (docError || !document) {
        return res.status(404).json({ error: 'Document not found' });
      }

      // Check access: admin or purchased
      let hasAccess = userRole === 'admin';

      if (!hasAccess) {
        const { data: purchase } = await supabase
          .from('purchases')
          .select('id')
          .eq('user_id', userId)
          .eq('content_id', id)
          .eq('content_type', 'DOCUMENT')
          .eq('payment_status', 'completed')
          .single();

        hasAccess = !!purchase;

        // Update access tracking
        if (purchase) {
          await supabase
            .from('purchases')
            .update({
              access_count: supabase.raw('access_count + 1'),
              last_accessed_at: new Date().toISOString()
            })
            .eq('id', purchase.id);
        }
      }

      if (!hasAccess) {
        return res.status(403).json({ error: 'Purchase required to access this document' });
      }

      // Generate signed URL
      const signedUrl = await storageService.getDocumentDownloadUrl(document.storage_path);

      // Update download count
      await supabase
        .from('documents')
        .update({ download_count: supabase.raw('download_count + 1') })
        .eq('id', id);

      res.json({
        success: true,
        data: {
          url: signedUrl,
          expires_in_minutes: 30,
          document: {
            id: document.id,
            title: document.title,
            file_size: document.file_size
          }
        }
      });
    } catch (error) {
      console.error('Get document access URL error:', error);
      res.status(500).json({ error: 'Failed to generate access URL' });
    }
  }

  /**
   * Create document (Admin only)
   */
  async createDocument(req, res) {
    try {
      const { course_id, title, description, price, page_count, thumbnail_url } = req.body;
      const file = req.file;

      if (!file) {
        return res.status(400).json({ error: 'File is required' });
      }

      if (!course_id || !title || price === undefined) {
        return res.status(400).json({ error: 'Course ID, title, and price are required' });
      }

      // Get course info
      const { data: course } = await supabase
        .from('courses')
        .select('name')
        .eq('id', course_id)
        .single();

      if (!course) {
        return res.status(404).json({ error: 'Course not found' });
      }

      // Upload file to cloud storage
      const uploadResult = await storageService.uploadCourseContent(
        file,
        course.name,
        'DOCUMENT'
      );

      // Create document record
      const { data, error } = await supabase
        .from('documents')
        .insert([{
          course_id,
          title,
          description,
          price: parseFloat(price),
          storage_path: uploadResult.storagePath,
          file_size: uploadResult.size,
          mime_type: uploadResult.mimeType,
          page_count: page_count ? parseInt(page_count) : null,
          thumbnail_url
        }])
        .select()
        .single();

      if (error) {
        console.error('Create document error:', error);
        // Cleanup uploaded file
        await storageService.deleteByPath(uploadResult.storagePath).catch(console.error);
        return res.status(500).json({ error: 'Failed to create document' });
      }

      res.status(201).json({ success: true, data });
    } catch (error) {
      console.error('Create document error:', error);
      res.status(500).json({ error: 'Failed to create document' });
    }
  }

  /**
   * Update document (Admin only)
   */
  async updateDocument(req, res) {
    try {
      const { id } = req.params;
      const { title, description, price, page_count, thumbnail_url, is_active } = req.body;

      const updateData = {};
      if (title !== undefined) updateData.title = title;
      if (description !== undefined) updateData.description = description;
      if (price !== undefined) updateData.price = parseFloat(price);
      if (page_count !== undefined) updateData.page_count = parseInt(page_count);
      if (thumbnail_url !== undefined) updateData.thumbnail_url = thumbnail_url;
      if (is_active !== undefined) updateData.is_active = is_active;

      const { data, error } = await supabase
        .from('documents')
        .update(updateData)
        .eq('id', id)
        .select()
        .single();

      if (error || !data) {
        console.error('Update document error:', error);
        return res.status(500).json({ error: 'Failed to update document' });
      }

      res.json({ success: true, data });
    } catch (error) {
      console.error('Update document error:', error);
      res.status(500).json({ error: 'Failed to update document' });
    }
  }

  /**
   * Get signed upload URL for direct client upload (Admin only)
   */
  async getUploadUrl(req, res) {
    try {
      const { course_id, filename, mime_type } = req.body;

      if (!course_id || !filename || !mime_type) {
        return res.status(400).json({ error: 'Course ID, filename, and MIME type are required' });
      }

      // Validate MIME type for documents
      const allowedTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
      if (!allowedTypes.includes(mime_type.toLowerCase())) {
        return res.status(400).json({ error: 'Invalid file type. Only PDF and images are allowed.' });
      }

      // Get course info
      const { data: course } = await supabase
        .from('courses')
        .select('name')
        .eq('id', course_id)
        .single();

      if (!course) {
        return res.status(404).json({ error: 'Course not found' });
      }

      // Generate signed upload URL
      const uploadData = await storageService.getSignedUploadUrl(
        course.name,
        'DOCUMENT',
        filename,
        mime_type
      );

      res.json({
        success: true,
        data: uploadData
      });
    } catch (error) {
      console.error('Get upload URL error:', error);
      res.status(500).json({ error: 'Failed to generate upload URL' });
    }
  }

  /**
   * Confirm upload and create document record (Admin only)
   */
  async confirmUpload(req, res) {
    try {
      const { course_id, title, description, price, storage_path, file_size, mime_type } = req.body;

      if (!course_id || !title || price === undefined || !storage_path) {
        return res.status(400).json({ error: 'Missing required fields' });
      }

      // Create document record
      const { data, error } = await supabase
        .from('documents')
        .insert([{
          course_id,
          title,
          description: description || '',
          price: parseFloat(price),
          storage_path,
          file_size: file_size || 0,
          mime_type: mime_type || 'application/pdf',
          is_active: true
        }])
        .select()
        .single();

      if (error) {
        console.error('Confirm upload error:', error);
        return res.status(500).json({ error: 'Failed to create document record' });
      }

      res.json({
        success: true,
        data,
        message: 'Document uploaded successfully'
      });
    } catch (error) {
      console.error('Confirm upload error:', error);
      res.status(500).json({ error: 'Failed to create document' });
    }
  }

  /**
   * Delete document (Admin only)
   */
  async deleteDocument(req, res) {
    try {
      const { id } = req.params;

      // Get document to delete file from storage
      const { data: document } = await supabase
        .from('documents')
        .select('storage_path')
        .eq('id', id)
        .single();

      if (document && document.storage_path) {
        await storageService.deleteByPath(document.storage_path).catch(console.error);
      }

      const { error } = await supabase
        .from('documents')
        .delete()
        .eq('id', id);

      if (error) {
        console.error('Delete document error:', error);
        return res.status(500).json({ error: 'Failed to delete document' });
      }

      res.json({ success: true, message: 'Document deleted successfully' });
    } catch (error) {
      console.error('Delete document error:', error);
      res.status(500).json({ error: 'Failed to delete document' });
    }
  }
}

module.exports = new DocumentController();
