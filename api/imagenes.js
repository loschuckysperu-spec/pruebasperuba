const { v2: cloudinary } = require('cloudinary');
const mongoose = require('mongoose');
const { connectDatabase } = require('../lib/db');
const { ImagenPar } = require('../lib/imagen-model');

// Credenciales de Cloudinary integradas únicamente en esta función del servidor.
// Este archivo no se envía al navegador.
const CLOUDINARY_CREDENTIALS = Object.freeze({
  cloudName: 'glhzakbq',
  apiKey: '657535249683599',
  apiSecret: 'mBuCKoPJV3Wh1qhxPqxwOAJmi4M'
});

const FOLDER = 'panel-imagenes';

function json(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

function parseBody(req) {
  if (!req.body) return {};
  if (typeof req.body === 'object') return req.body;

  try {
    return JSON.parse(req.body);
  } catch {
    return {};
  }
}

function configureCloudinary() {
  const { cloudName, apiKey, apiSecret } = CLOUDINARY_CREDENTIALS;

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error('Faltan credenciales de Cloudinary en api/imagenes.js.');
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true
  });

  return { cloudName, apiKey, apiSecret };
}

function normalizeImage(value, cloudName) {
  if (!value || typeof value !== 'object') return null;

  const url = String(value.url || value.secure_url || '').trim();
  const publicId = String(value.publicId || value.public_id || '').trim();
  const expectedUrl = `https://res.cloudinary.com/${cloudName}/`;

  if (!url.startsWith(expectedUrl)) {
    throw new Error('La URL de la imagen no pertenece al Cloudinary configurado.');
  }

  if (!publicId.startsWith(`${FOLDER}/`)) {
    throw new Error('El publicId de la imagen no pertenece a la carpeta permitida.');
  }

  return {
    url,
    publicId,
    width: Number.isFinite(Number(value.width)) ? Number(value.width) : null,
    height: Number.isFinite(Number(value.height)) ? Number(value.height) : null,
    format: value.format ? String(value.format) : null,
    bytes: Number.isFinite(Number(value.bytes)) ? Number(value.bytes) : null
  };
}

async function destroyImage(publicId) {
  if (!publicId) return;
  await cloudinary.uploader.destroy(publicId, {
    resource_type: 'image',
    invalidate: true
  });
}

module.exports = async function handler(req, res) {
  res.setHeader('Allow', 'GET, POST, PUT, DELETE');

  try {
    const action = String(req.query?.action || '');

    if (req.method === 'POST' && action === 'firma') {
      const { cloudName, apiKey, apiSecret } = configureCloudinary();
      const timestamp = Math.floor(Date.now() / 1000);
      const params = {
        timestamp,
        folder: FOLDER,
        unique_filename: 'true',
        overwrite: 'false'
      };

      const signature = cloudinary.utils.api_sign_request(params, apiSecret);

      return json(res, 200, {
        ok: true,
        uploadUrl: `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
        apiKey,
        signature,
        params,
        maxBytes: 12582912
      });
    }

    await connectDatabase();

    if (req.method === 'GET') {
      const registros = await ImagenPar.find().sort({ createdAt: -1 }).lean();
      return json(res, 200, { ok: true, total: registros.length, imagenes: registros });
    }

    if (req.method === 'POST') {
      const { cloudName } = configureCloudinary();
      const body = parseBody(req);
      const imagen1 = normalizeImage(body.imagen1, cloudName);
      const imagen2 = normalizeImage(body.imagen2, cloudName);

      if (!imagen1 || !imagen2) {
        return json(res, 400, {
          ok: false,
          error: 'Debes enviar exactamente imagen1 e imagen2.'
        });
      }

      const registro = await ImagenPar.create({ imagen1, imagen2 });
      return json(res, 201, {
        ok: true,
        mensaje: 'Par de imágenes guardado correctamente.',
        imagen: registro
      });
    }

    if (req.method === 'PUT') {
      const { cloudName } = configureCloudinary();
      const id = String(req.query?.id || '');

      if (!mongoose.isValidObjectId(id)) {
        return json(res, 400, { ok: false, error: 'ID no válido.' });
      }

      const registro = await ImagenPar.findById(id);
      if (!registro) {
        return json(res, 404, { ok: false, error: 'Registro no encontrado.' });
      }

      const body = parseBody(req);
      const imagen1Nueva = body.imagen1 ? normalizeImage(body.imagen1, cloudName) : null;
      const imagen2Nueva = body.imagen2 ? normalizeImage(body.imagen2, cloudName) : null;
      const anteriores = [];

      if (imagen1Nueva) {
        anteriores.push(registro.imagen1.publicId);
        registro.imagen1 = imagen1Nueva;
      }

      if (imagen2Nueva) {
        anteriores.push(registro.imagen2.publicId);
        registro.imagen2 = imagen2Nueva;
      }

      if (!imagen1Nueva && !imagen2Nueva) {
        return json(res, 400, {
          ok: false,
          error: 'Selecciona al menos una imagen para reemplazar.'
        });
      }

      await registro.save();
      const eliminaciones = await Promise.allSettled(anteriores.map(destroyImage));
      const advertencias = eliminaciones.filter((item) => item.status === 'rejected').length;

      return json(res, 200, {
        ok: true,
        mensaje: 'Imágenes actualizadas correctamente.',
        advertencias,
        imagen: registro
      });
    }

    if (req.method === 'DELETE') {
      configureCloudinary();
      const id = String(req.query?.id || '');

      if (!mongoose.isValidObjectId(id)) {
        return json(res, 400, { ok: false, error: 'ID no válido.' });
      }

      const registro = await ImagenPar.findById(id);
      if (!registro) {
        return json(res, 404, { ok: false, error: 'Registro no encontrado.' });
      }

      const eliminaciones = await Promise.allSettled([
        destroyImage(registro.imagen1.publicId),
        destroyImage(registro.imagen2.publicId)
      ]);

      await registro.deleteOne();

      return json(res, 200, {
        ok: true,
        mensaje: 'El par se eliminó del panel, MongoDB y Cloudinary.',
        advertencias: eliminaciones.filter((item) => item.status === 'rejected').length
      });
    }

    return json(res, 405, { ok: false, error: 'Método no permitido.' });
  } catch (error) {
    console.error('API /api/imagenes:', error);
    return json(res, 500, {
      ok: false,
      error: 'No se pudo completar la operación.',
      detalle: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};
