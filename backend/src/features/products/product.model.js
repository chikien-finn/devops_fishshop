import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Tên sản phẩm không được để trống'],
      trim: true,
      maxlength: [150, 'Tên sản phẩm tối đa 150 ký tự'],
    },
    slug: {
      type: String,
      trim: true,
      index: true,
    },
    description: {
      type: String,
      default: '',
      maxlength: [10000, 'Mô tả tối đa 10000 ký tự'],
    },
    price: {
      type: Number,
      required: [true, 'Giá sản phẩm không được để trống'],
      min: [0, 'Giá sản phẩm không được âm'],
      max: [1000000000, 'Giá sản phẩm tối đa 1 tỷ VNĐ'],
    },
    oldPrice: {
      type: Number,
      default: null,
      min: 0,
      max: [1000000000, 'Giá cũ tối đa 1 tỷ VNĐ'],
    },
    discount: {
      type: String,
      default: '',
    },
    category: {
      type: String,
      enum: ['fish', 'plant', 'accessory', 'tank', 'food'],
      default: 'fish',
    },
    subCategory: {
      type: String,
      default: '',
    },
    categoryName: {
      type: String,
      default: '',
    },
    homeSections: {
      type: [String],
      default: [],
    },
    stock: {
      type: Number,
      default: 0,
    },
    soldOut: {
      type: Boolean,
      default: false,
    },
    actionText: {
      type: String,
      default: 'TÙY CHỌN',
    },
    images: {
      type: [String],
      default: [],
    },
    sizes: {
      type: [String],
      default: [],
    },
    specs: {
      ph: { type: String, default: '6.5 - 7.5' },
      temp: { type: String, default: '26 - 28°C' },
      food: { type: String, default: 'Cám, trùn chỉ, bobo...' },
      habit: { type: String, default: 'Hiền lành, bơi theo đàn' },
    },
    origin: {
      type: String,
      default: 'Việt Nam',
    },
    waterType: {
      type: String,
      enum: ['freshwater', 'saltwater'],
      default: 'freshwater',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    searchTokens: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

productSchema.index({ isActive: 1, createdAt: -1 });
productSchema.index({ isActive: 1, category: 1, createdAt: -1 });
productSchema.index({ isActive: 1, category: 1, subCategory: 1, createdAt: -1 });
productSchema.index({ isActive: 1, subCategory: 1, createdAt: -1 });
productSchema.index({ isActive: 1, waterType: 1, createdAt: -1 });
productSchema.index({ isActive: 1, price: 1, createdAt: -1 });
productSchema.index({ isActive: 1, homeSections: 1, createdAt: -1 });
productSchema.index({ isActive: 1, stock: 1 });
productSchema.index({ category: 1, createdAt: -1 });
productSchema.index({ stock: 1, createdAt: -1 });
productSchema.index({ category: 1, waterType: 1, stock: 1, price: 1 });
productSchema.index({ name: 1 });
productSchema.index({ searchTokens: 1, isActive: 1, createdAt: -1 });
productSchema.index({ searchTokens: 1, isActive: 1, price: 1 });
productSchema.index(
  { name: 'text', categoryName: 'text', origin: 'text' },
  { default_language: 'none', name: 'product_text_idx' }
);
productSchema.index({ createdAt: -1 });

export default mongoose.model('Product', productSchema);
