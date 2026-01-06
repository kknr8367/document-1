const supabase = require('../config/supabase');
const storageService = require('../services/storage.service');

class VideoController {
  /**
   * Get all videos with optional filtering
   */
  async getAllVideos(req, res) {
    try {
      const { course_id, page = 1, limit = 20 } = req.query;
      const offset = (page - 1) * limit;

      let query = supabase
        .from('videos')
        .select('*, courses(id, name, slug)', { count: 'exact' })
        .eq('is_active', true);

      if (course_id) {
        query = query.eq('course_id', course_id);
      }

      const { data, error, count } = await query
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);

      if (error) {
        console.error('Get videos error:', error);
        return res.status(500).json({ error: 'Failed to fetch videos' });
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
      console.error('Get videos error:', error);
      res.status(500).json({ error: 'Failed to fetch videos' });
    }
  }

  /**
   * Get videos by course slug
   */
  async getVideosByCourse(req, res) {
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

      // Get videos
      const { data: videos, error: videoError } = await supabase
        .from('videos')
        .select('*')
        .eq('course_id', course.id)
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      if (videoError) {
        console.error('Get videos error:', videoError);
        return res.status(500).json({ error: 'Failed to fetch videos' });
      }

      // If user is authenticated, check purchases
      let purchasedIds = [];
      if (userId) {
        const { data: purchases } = await supabase
          .from('purchases')
          .select('content_id')
          .eq('user_id', userId)
          .eq('content_type', 'VIDEO')
          .eq('payment_status', 'completed');

        if (purchases) {
          purchasedIds = purchases.map(p => p.content_id);
        }
      }

      // Add purchased flag to each video
      const videosWithPurchaseInfo = videos.map(video => ({
        ...video,
        is_purchased: purchasedIds.includes(video.id),
        storage_path: undefined // Don't expose storage path to client
      }));

      res.json({
        success: true,
        data: {
          course,
          videos: videosWithPurchaseInfo
        }
      });
    } catch (error) {
      console.error('Get videos by course error:', error);
      res.status(500).json({ error: 'Failed to fetch videos' });
    }
  }

  /**
   * Get video by ID
   */
  async getVideoById(req, res) {
    try {
      const { id } = req.params;
      const userId = req.user?.id;

      const { data: video, error } = await supabase
        .from('videos')
        .select('*, courses(id, name, slug)')
        .eq('id', id)
        .eq('is_active', true)
        .single();

      if (error || !video) {
        return res.status(404).json({ error: 'Video not found' });
      }

      // Check if user purchased
      let isPurchased = false;
      if (userId) {
        const { data: purchase } = await supabase
          .from('purchases')
          .select('id')
          .eq('user_id', userId)
          .eq('content_id', id)
          .eq('content_type', 'VIDEO')
          .eq('payment_status', 'completed')
          .single();

        isPurchased = !!purchase;
      }

      res.json({
        success: true,
        data: {
          ...video,
          is_purchased: isPurchased,
          storage_path: undefined // Don't expose storage path
        }
      });
    } catch (error) {
      console.error('Get video error:', error);
      res.status(500).json({ error: 'Failed to fetch video' });
    }
  }

  /**
   * Get video stream URL (requires purchase or admin)
   */
  async getVideoStreamUrl(req, res) {
    try {
      const { id } = req.params;
      const userId = req.user.id;
      const userRole = req.user.role;

      // Get video
      const { data: video, error: videoError } = await supabase
        .from('videos')
        .select('*')
        .eq('id', id)
        .eq('is_active', true)
        .single();

      if (videoError || !video) {
        return res.status(404).json({ error: 'Video not found' });
      }

      // Check access: admin or purchased
      let hasAccess = userRole === 'admin';

      if (!hasAccess) {
        const { data: purchase } = await supabase
          .from('purchases')
          .select('id')
          .eq('user_id', userId)
          .eq('content_id', id)
          .eq('content_type', 'VIDEO')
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
        return res.status(403).json({ error: 'Purchase required to access this video' });
      }

      // Generate signed URL for streaming (4 hours)
      const streamUrl = await storageService.getVideoStreamUrl(video.storage_path);

      // Update view count
      await supabase
        .from('videos')
        .update({ view_count: supabase.raw('view_count + 1') })
        .eq('id', id);

      res.json({
        success: true,
        data: {
          stream_url: streamUrl,
          expires_in_minutes: 240,
          video: {
            id: video.id,
            title: video.title,
            duration_seconds: video.duration_seconds,
            resolution: video.resolution
          }
        }
      });
    } catch (error) {
      console.error('Get video stream URL error:', error);
      res.status(500).json({ error: 'Failed to generate stream URL' });
    }
  }

  /**
   * Create video (Admin only)
   */
  async createVideo(req, res) {
    try {
      const { course_id, title, description, price, duration_seconds, resolution, thumbnail_url } = req.body;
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
        'VIDEO'
      );

      // Create video record
      const { data, error } = await supabase
        .from('videos')
        .insert([{
          course_id,
          title,
          description,
          price: parseFloat(price),
          storage_path: uploadResult.storagePath,
          file_size: uploadResult.size,
          mime_type: uploadResult.mimeType,
          duration_seconds: duration_seconds ? parseInt(duration_seconds) : null,
          resolution,
          thumbnail_url
        }])
        .select()
        .single();

      if (error) {
        console.error('Create video error:', error);
        // Cleanup uploaded file
        await storageService.deleteByPath(uploadResult.storagePath).catch(console.error);
        return res.status(500).json({ error: 'Failed to create video' });
      }

      res.status(201).json({ success: true, data });
    } catch (error) {
      console.error('Create video error:', error);
      res.status(500).json({ error: 'Failed to create video' });
    }
  }

  /**
   * Update video (Admin only)
   */
  async updateVideo(req, res) {
    try {
      const { id } = req.params;
      const { title, description, price, duration_seconds, resolution, thumbnail_url, is_active } = req.body;

      const updateData = {};
      if (title !== undefined) updateData.title = title;
      if (description !== undefined) updateData.description = description;
      if (price !== undefined) updateData.price = parseFloat(price);
      if (duration_seconds !== undefined) updateData.duration_seconds = parseInt(duration_seconds);
      if (resolution !== undefined) updateData.resolution = resolution;
      if (thumbnail_url !== undefined) updateData.thumbnail_url = thumbnail_url;
      if (is_active !== undefined) updateData.is_active = is_active;

      const { data, error } = await supabase
        .from('videos')
        .update(updateData)
        .eq('id', id)
        .select()
        .single();

      if (error || !data) {
        console.error('Update video error:', error);
        return res.status(500).json({ error: 'Failed to update video' });
      }

      res.json({ success: true, data });
    } catch (error) {
      console.error('Update video error:', error);
      res.status(500).json({ error: 'Failed to update video' });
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

      // Validate MIME type for videos
      const allowedTypes = ['video/mp4', 'video/webm', 'video/ogg', 'video/quicktime', 'video/x-msvideo', 'video/x-matroska'];
      if (!allowedTypes.includes(mime_type.toLowerCase()) && !mime_type.startsWith('video/')) {
        return res.status(400).json({ error: 'Invalid file type. Only video files are allowed.' });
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
        'VIDEO',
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
   * Confirm upload and create video record (Admin only)
   */
  async confirmUpload(req, res) {
    try {
      const { course_id, title, description, price, storage_path, file_size, mime_type, duration } = req.body;

      if (!course_id || !title || price === undefined || !storage_path) {
        return res.status(400).json({ error: 'Missing required fields' });
      }

      // Create video record
      const { data, error } = await supabase
        .from('videos')
        .insert([{
          course_id,
          title,
          description: description || '',
          price: parseFloat(price),
          storage_path,
          file_size: file_size || 0,
          mime_type: mime_type || 'video/mp4',
          duration_seconds: duration || 0,
          is_active: true
        }])
        .select()
        .single();

      if (error) {
        console.error('Confirm upload error:', error);
        return res.status(500).json({ error: 'Failed to create video record' });
      }

      res.json({
        success: true,
        data,
        message: 'Video uploaded successfully'
      });
    } catch (error) {
      console.error('Confirm upload error:', error);
      res.status(500).json({ error: 'Failed to create video' });
    }
  }

  /**
   * Delete video (Admin only)
   */
  async deleteVideo(req, res) {
    try {
      const { id } = req.params;

      // Get video to delete file from storage
      const { data: video } = await supabase
        .from('videos')
        .select('storage_path')
        .eq('id', id)
        .single();

      if (video && video.storage_path) {
        await storageService.deleteByPath(video.storage_path).catch(console.error);
      }

      const { error } = await supabase
        .from('videos')
        .delete()
        .eq('id', id);

      if (error) {
        console.error('Delete video error:', error);
        return res.status(500).json({ error: 'Failed to delete video' });
      }

      res.json({ success: true, message: 'Video deleted successfully' });
    } catch (error) {
      console.error('Delete video error:', error);
      res.status(500).json({ error: 'Failed to delete video' });
    }
  }
}

module.exports = new VideoController();
