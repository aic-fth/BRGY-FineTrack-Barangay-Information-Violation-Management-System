const express = require('express');
const router = express.Router();
const { DocumentRequest, Resident } = require('../models/index');

router.get('/:documentId', async (req, res) => {
  try {
    const request = await DocumentRequest.findByPk(req.params.documentId, {
      include: [Resident]
    });

    if (!request) {
      return res.status(404).json({ valid: false, message: 'Document not found' });
    }

    if (request.status !== 'completed') {
      return res.status(200).json({
        valid: false,
        message: 'Document request is not yet completed',
        status: request.status
      });
    }

    res.json({
      valid: true,
      document_type: request.document_type,
      resident_name: request.Resident?.full_name || 'Unknown',
      status: request.status,
      created_at: request.created_at
    });
  } catch (error) {
    res.status(500).json({ valid: false, error: error.message });
  }
});

module.exports = router;

