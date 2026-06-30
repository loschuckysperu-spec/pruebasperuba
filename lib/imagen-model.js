const mongoose = require('mongoose');

const imagenSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    publicId: { type: String, required: true, trim: true },
    width: { type: Number, default: null },
    height: { type: Number, default: null },
    format: { type: String, default: null },
    bytes: { type: Number, default: null }
  },
  { _id: false }
);

const imagenParSchema = new mongoose.Schema(
  {
    imagen1: { type: imagenSchema, required: true },
    imagen2: { type: imagenSchema, required: true }
  },
  {
    timestamps: true,
    collection: 'imagenes'
  }
);

const ImagenPar =
  mongoose.models.ImagenPar || mongoose.model('ImagenPar', imagenParSchema);

module.exports = { ImagenPar };
