const supabase = require('../config/supabase');

class ModuleController {
  // Get all modules
  async getAllModules(req, res) {
    try {
      const { data: modules, error } = await supabase
        .from('modules')
        .select('*')
        .eq('is_active', true)
        .order('display_order', { ascending: true });

      if (error) {
        return res.status(500).json({ error: 'Failed to fetch modules' });
      }

      res.json({ success: true, modules });
    } catch (error) {
      console.error('Get modules error:', error);
      res.status(500).json({ error: 'Failed to fetch modules' });
    }
  }

  // Get single module by slug
  async getModuleBySlug(req, res) {
    try {
      const { slug } = req.params;

      const { data: module, error } = await supabase
        .from('modules')
        .select('*')
        .eq('slug', slug)
        .eq('is_active', true)
        .single();

      if (error || !module) {
        return res.status(404).json({ error: 'Module not found' });
      }

      res.json({ success: true, module });
    } catch (error) {
      console.error('Get module error:', error);
      res.status(500).json({ error: 'Failed to fetch module' });
    }
  }

  // Get products by module
  async getModuleProducts(req, res) {
    try {
      const { slug } = req.params;
      const { page = 1, limit = 20 } = req.query;

      // Get module first
      const { data: module, error: moduleError } = await supabase
        .from('modules')
        .select('id, name, slug')
        .eq('slug', slug)
        .eq('is_active', true)
        .single();

      if (moduleError || !module) {
        return res.status(404).json({ error: 'Module not found' });
      }

      // Get products for this module
      const offset = (page - 1) * limit;
      const { data: products, error: productsError, count } = await supabase
        .from('products')
        .select('*', { count: 'exact' })
        .eq('module_id', module.id)
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);

      if (productsError) {
        return res.status(500).json({ error: 'Failed to fetch products' });
      }

      res.json({
        success: true,
        module,
        products,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: count,
          totalPages: Math.ceil(count / limit)
        }
      });
    } catch (error) {
      console.error('Get module products error:', error);
      res.status(500).json({ error: 'Failed to fetch products' });
    }
  }

  // Admin: Create module
  async createModule(req, res) {
    try {
      const { name, slug, description, displayOrder } = req.body;

      const { data: module, error } = await supabase
        .from('modules')
        .insert([{
          name,
          slug,
          description,
          display_order: displayOrder || 0
        }])
        .select()
        .single();

      if (error) {
        return res.status(500).json({ error: 'Failed to create module' });
      }

      res.status(201).json({ success: true, module });
    } catch (error) {
      console.error('Create module error:', error);
      res.status(500).json({ error: 'Failed to create module' });
    }
  }

  // Admin: Update module
  async updateModule(req, res) {
    try {
      const { id } = req.params;
      const { name, slug, description, displayOrder, isActive } = req.body;

      const updateData = {};
      if (name !== undefined) updateData.name = name;
      if (slug !== undefined) updateData.slug = slug;
      if (description !== undefined) updateData.description = description;
      if (displayOrder !== undefined) updateData.display_order = displayOrder;
      if (isActive !== undefined) updateData.is_active = isActive;

      const { data: module, error } = await supabase
        .from('modules')
        .update(updateData)
        .eq('id', id)
        .select()
        .single();

      if (error) {
        return res.status(500).json({ error: 'Failed to update module' });
      }

      res.json({ success: true, module });
    } catch (error) {
      console.error('Update module error:', error);
      res.status(500).json({ error: 'Failed to update module' });
    }
  }

  // Admin: Delete module
  async deleteModule(req, res) {
    try {
      const { id } = req.params;

      const { error } = await supabase
        .from('modules')
        .delete()
        .eq('id', id);

      if (error) {
        return res.status(500).json({ error: 'Failed to delete module' });
      }

      res.json({ success: true, message: 'Module deleted successfully' });
    } catch (error) {
      console.error('Delete module error:', error);
      res.status(500).json({ error: 'Failed to delete module' });
    }
  }
}

module.exports = new ModuleController();
