const supabase = require('../config/supabase');

class CategoryController {
  // Get all categories
  async getAllCategories(req, res) {
    try {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .order('name');

      if (error) {
        return res.status(500).json({ error: 'Failed to fetch categories' });
      }

      res.json({ success: true, data });
    } catch (error) {
      console.error('Get categories error:', error);
      res.status(500).json({ error: 'Failed to fetch categories' });
    }
  }

  // Get category by ID
  async getCategoryById(req, res) {
    try {
      const { id } = req.params;

      const { data, error } = await supabase
        .from('categories')
        .select('*, products(*)')
        .eq('id', id)
        .single();

      if (error || !data) {
        return res.status(404).json({ error: 'Category not found' });
      }

      res.json({ success: true, data });
    } catch (error) {
      console.error('Get category error:', error);
      res.status(500).json({ error: 'Failed to fetch category' });
    }
  }

  // Create category (Admin)
  async createCategory(req, res) {
    try {
      const { name, description, slug } = req.body;

      const { data, error } = await supabase
        .from('categories')
        .insert([{
          name,
          description,
          slug: slug || name.toLowerCase().replace(/\s+/g, '-'),
          created_at: new Date().toISOString()
        }])
        .select()
        .single();

      if (error) {
        return res.status(500).json({ error: 'Failed to create category' });
      }

      res.status(201).json({ success: true, data });
    } catch (error) {
      console.error('Create category error:', error);
      res.status(500).json({ error: 'Failed to create category' });
    }
  }

  // Update category (Admin)
  async updateCategory(req, res) {
    try {
      const { id } = req.params;
      const { name, description, slug } = req.body;

      const { data, error } = await supabase
        .from('categories')
        .update({
          name,
          description,
          slug,
          updated_at: new Date().toISOString()
        })
        .eq('id', id)
        .select()
        .single();

      if (error) {
        return res.status(500).json({ error: 'Failed to update category' });
      }

      res.json({ success: true, data });
    } catch (error) {
      console.error('Update category error:', error);
      res.status(500).json({ error: 'Failed to update category' });
    }
  }

  // Delete category (Admin)
  async deleteCategory(req, res) {
    try {
      const { id } = req.params;

      const { error } = await supabase
        .from('categories')
        .delete()
        .eq('id', id);

      if (error) {
        return res.status(500).json({ error: 'Failed to delete category' });
      }

      res.json({ success: true, message: 'Category deleted successfully' });
    } catch (error) {
      console.error('Delete category error:', error);
      res.status(500).json({ error: 'Failed to delete category' });
    }
  }
}

module.exports = new CategoryController();
