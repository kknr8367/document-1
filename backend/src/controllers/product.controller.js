const supabase = require('../config/supabase');
const storageService = require('../services/storage.service');

class ProductController {
  // Get all products
  async getAllProducts(req, res) {
    try {
      const { module, search, page = 1, limit = 20 } = req.query;
      const offset = (page - 1) * limit;

      let query = supabase
        .from('products')
        .select('*, modules(id, name, slug)', { count: 'exact' })
        .eq('is_active', true);

      if (module) {
        query = query.eq('module_id', module);
      }

      if (search) {
        query = query.or(`title.ilike.%${search}%,description.ilike.%${search}%`);
      }

      const { data, error, count } = await query
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);

      if (error) {
        return res.status(500).json({ error: 'Failed to fetch products' });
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
      console.error('Get products error:', error);
      res.status(500).json({ error: 'Failed to fetch products' });
    }
  }

  // Search products
  async searchProducts(req, res) {
    try {
      const { q } = req.query;

      if (!q) {
        return res.status(400).json({ error: 'Search query is required' });
      }

      const { data, error } = await supabase
        .from('products')
        .select('*, modules(id, name, slug)')
        .eq('is_active', true)
        .or(`title.ilike.%${q}%,description.ilike.%${q}%`)
        .limit(10);

      if (error) {
        return res.status(500).json({ error: 'Search failed' });
      }

      res.json({ success: true, data });
    } catch (error) {
      console.error('Search error:', error);
      res.status(500).json({ error: 'Search failed' });
    }
  }

  // Get product by ID
  async getProductById(req, res) {
    try {
      const { id } = req.params;

      const { data, error } = await supabase
        .from('products')
        .select('*, modules(id, name, slug)')
        .eq('id', id)
        .eq('is_active', true)
        .single();

      if (error || !data) {
        return res.status(404).json({ error: 'Product not found' });
      }

      res.json({ success: true, data });
    } catch (error) {
      console.error('Get product error:', error);
      res.status(500).json({ error: 'Failed to fetch product' });
    }
  }

  // Create product (Admin only)
  async createProduct(req, res) {
    try {
      console.log('req.body:', req.body);
      console.log('req.body type:', typeof req.body);
      console.log('req.body keys:', Object.keys(req.body));
      console.log('req.files:', req.files ? Object.keys(req.files) : 'none');
      console.log('Content-Type:', req.headers['content-type']);
      
      // Log each field individually
      console.log('Individual fields:');
      console.log('  title:', req.body.title);
      console.log('  description:', req.body.description);
      console.log('  price:', req.body.price);
      console.log('  categoryId:', req.body.categoryId);

      const {
        title,
        description,
        price,
        moduleId,
        tags,
        examType,
        year
      } = req.body;

      // Validate required fields (description is optional)
      if (!title || !price || !moduleId) {
        console.log('Validation failed - missing fields');
        return res.status(400).json({ 
          error: 'Missing required fields: title, price, moduleId',
          received: { title, description, price, moduleId }
        });
      }

      let pdfUrl, thumbnailUrl, sampleUrl;

      // First create the product to get its ID
      const { data: newProduct, error: insertError } = await supabase
        .from('products')
        .insert([{
          title,
          description,
          price: parseFloat(price),
          module_id: moduleId,
          created_at: new Date().toISOString()
        }])
        .select()
        .single();

      if (insertError) {
        console.error('Database insert error:', insertError);
        return res.status(500).json({ 
          error: 'Failed to create product', 
          details: insertError.message 
        });
      }

      const productId = newProduct.id;

      // Upload files to storage with product ID for organized folders
      if (req.files) {
        try {
          let fileType = null;
          let fileSize = null;
          
          if (req.files.pdf) {
            console.log('Uploading file:', req.files.pdf[0].originalname);
            const file = req.files.pdf[0];
            pdfUrl = await storageService.uploadFile(file, 'pdfs', productId);
            
            // Detect file type based on mimetype
            if (file.mimetype.startsWith('video/')) {
              fileType = 'video';
            } else if (file.mimetype === 'application/pdf') {
              fileType = 'document';
            }
            fileSize = file.size;
            console.log('File uploaded:', pdfUrl, 'Type:', fileType);
          }
          if (req.files.thumbnail) {
            console.log('Uploading thumbnail:', req.files.thumbnail[0].originalname);
            thumbnailUrl = await storageService.uploadFile(req.files.thumbnail[0], 'thumbnails', productId);
            console.log('Thumbnail uploaded:', thumbnailUrl);
          }
          if (req.files.sample) {
            console.log('Uploading sample:', req.files.sample[0].originalname);
            sampleUrl = await storageService.uploadFile(req.files.sample[0], 'samples', productId);
            console.log('Sample uploaded:', sampleUrl);
          }

          // Update product with file URLs and metadata
          const { data: updatedProduct, error: updateError } = await supabase
            .from('products')
            .update({
              file_url: pdfUrl,
              thumbnail_url: thumbnailUrl,
              sample_url: sampleUrl,
              file_type: fileType,
              file_size: fileSize
            })
            .eq('id', productId)
            .select()
            .single();

          if (updateError) {
            console.error('Failed to update product with file URLs:', updateError);
          } else {
            console.log('Product updated with file URLs and metadata');
            return res.status(201).json({ success: true, data: updatedProduct });
          }
        } catch (uploadError) {
          console.error('File upload error:', uploadError);
          return res.status(500).json({ 
            error: 'File upload failed', 
            details: uploadError.message 
          });
        }
      }

      console.log('Product created successfully:', productId);
      res.status(201).json({ success: true, data: newProduct });
    } catch (error) {
      console.error('Create product error:', error);
      res.status(500).json({ 
        error: 'Failed to create product',
        details: error.message
      });
    }
  }

  // Update product (Admin only)
  async updateProduct(req, res) {
    try {
      const { id } = req.params;
      const updateData = { ...req.body };

      // Upload new files if provided
      if (req.files) {
        if (req.files.pdf) {
          updateData.pdf_url = await storageService.uploadFile(req.files.pdf[0], 'pdfs');
        }
        if (req.files.thumbnail) {
          updateData.thumbnail_url = await storageService.uploadFile(req.files.thumbnail[0], 'thumbnails');
        }
        if (req.files.sample) {
          updateData.sample_url = await storageService.uploadFile(req.files.sample[0], 'samples');
        }
      }

      if (updateData.tags && typeof updateData.tags === 'string') {
        updateData.tags = JSON.parse(updateData.tags);
      }

      updateData.updated_at = new Date().toISOString();

      const { data, error } = await supabase
        .from('products')
        .update(updateData)
        .eq('id', id)
        .select()
        .single();

      if (error) {
        return res.status(500).json({ error: 'Failed to update product' });
      }

      res.json({ success: true, data });
    } catch (error) {
      console.error('Update product error:', error);
      res.status(500).json({ error: 'Failed to update product' });
    }
  }

  // Delete product (Admin only)
  async deleteProduct(req, res) {
    try {
      const { id } = req.params;

      const { error } = await supabase
        .from('products')
        .delete()
        .eq('id', id);

      if (error) {
        return res.status(500).json({ error: 'Failed to delete product' });
      }

      res.json({ success: true, message: 'Product deleted successfully' });
    } catch (error) {
      console.error('Delete product error:', error);
      res.status(500).json({ error: 'Failed to delete product' });
    }
  }
}

module.exports = new ProductController();
