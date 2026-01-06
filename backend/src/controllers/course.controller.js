const supabase = require('../config/supabase');

class CourseController {
  /**
   * Get all active courses
   */
  async getAllCourses(req, res) {
    try {
      const { data, error } = await supabase
        .from('courses')
        .select('*')
        .eq('is_active', true)
        .order('display_order', { ascending: true });

      if (error) {
        console.error('Get courses error:', error);
        return res.status(500).json({ error: 'Failed to fetch courses' });
      }

      res.json({ success: true, data });
    } catch (error) {
      console.error('Get courses error:', error);
      res.status(500).json({ error: 'Failed to fetch courses' });
    }
  }

  /**
   * Get course by ID or slug
   */
  async getCourseBySlug(req, res) {
    try {
      const { slug } = req.params;

      const { data, error } = await supabase
        .from('courses')
        .select('*')
        .eq('slug', slug)
        .eq('is_active', true)
        .single();

      if (error || !data) {
        return res.status(404).json({ error: 'Course not found' });
      }

      res.json({ success: true, data });
    } catch (error) {
      console.error('Get course error:', error);
      res.status(500).json({ error: 'Failed to fetch course' });
    }
  }

  /**
   * Get course with content counts
   */
  async getCourseWithStats(req, res) {
    try {
      const { slug } = req.params;

      // Get course
      const { data: course, error: courseError } = await supabase
        .from('courses')
        .select('*')
        .eq('slug', slug)
        .eq('is_active', true)
        .single();

      if (courseError || !course) {
        return res.status(404).json({ error: 'Course not found' });
      }

      // Get document count
      const { count: documentCount } = await supabase
        .from('documents')
        .select('*', { count: 'exact', head: true })
        .eq('course_id', course.id)
        .eq('is_active', true);

      // Get video count
      const { count: videoCount } = await supabase
        .from('videos')
        .select('*', { count: 'exact', head: true })
        .eq('course_id', course.id)
        .eq('is_active', true);

      res.json({
        success: true,
        data: {
          ...course,
          document_count: documentCount || 0,
          video_count: videoCount || 0
        }
      });
    } catch (error) {
      console.error('Get course stats error:', error);
      res.status(500).json({ error: 'Failed to fetch course statistics' });
    }
  }

  /**
   * Create new course (Admin only)
   */
  async createCourse(req, res) {
    try {
      const { name, slug, description, thumbnail_url, display_order } = req.body;

      // Validate required fields
      if (!name || !slug) {
        return res.status(400).json({ error: 'Name and slug are required' });
      }

      const { data, error } = await supabase
        .from('courses')
        .insert([{
          name,
          slug,
          description,
          thumbnail_url,
          display_order: display_order || 0
        }])
        .select()
        .single();

      if (error) {
        if (error.code === '23505') { // Unique violation
          return res.status(400).json({ error: 'Course slug already exists' });
        }
        console.error('Create course error:', error);
        return res.status(500).json({ error: 'Failed to create course' });
      }

      res.status(201).json({ success: true, data });
    } catch (error) {
      console.error('Create course error:', error);
      res.status(500).json({ error: 'Failed to create course' });
    }
  }

  /**
   * Update course (Admin only)
   */
  async updateCourse(req, res) {
    try {
      const { id } = req.params;
      const { name, slug, description, thumbnail_url, display_order, is_active } = req.body;

      const updateData = {};
      if (name !== undefined) updateData.name = name;
      if (slug !== undefined) updateData.slug = slug;
      if (description !== undefined) updateData.description = description;
      if (thumbnail_url !== undefined) updateData.thumbnail_url = thumbnail_url;
      if (display_order !== undefined) updateData.display_order = display_order;
      if (is_active !== undefined) updateData.is_active = is_active;

      const { data, error } = await supabase
        .from('courses')
        .update(updateData)
        .eq('id', id)
        .select()
        .single();

      if (error || !data) {
        console.error('Update course error:', error);
        return res.status(500).json({ error: 'Failed to update course' });
      }

      res.json({ success: true, data });
    } catch (error) {
      console.error('Update course error:', error);
      res.status(500).json({ error: 'Failed to update course' });
    }
  }

  /**
   * Delete course (Admin only)
   */
  async deleteCourse(req, res) {
    try {
      const { id } = req.params;

      const { error } = await supabase
        .from('courses')
        .delete()
        .eq('id', id);

      if (error) {
        console.error('Delete course error:', error);
        return res.status(500).json({ error: 'Failed to delete course' });
      }

      res.json({ success: true, message: 'Course deleted successfully' });
    } catch (error) {
      console.error('Delete course error:', error);
      res.status(500).json({ error: 'Failed to delete course' });
    }
  }
}

module.exports = new CourseController();
