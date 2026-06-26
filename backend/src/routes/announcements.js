const express = require('express');
const fs = require('fs/promises');
const path = require('path');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { createNotification } = require('../utils/notifier');
const { User } = require('../models/index');

const router = express.Router();
const dataDir = path.join(__dirname, '..', 'data');
const dataFile = path.join(dataDir, 'announcements.json');

const DEFAULT_ANNOUNCEMENTS = [
  {
    id: 1,
    title: 'Community Clean-up Drive',
    content: 'Join us this Saturday for our monthly clean-up drive starting at 6 AM.',
    date: 'May 5, 2026',
    category: 'Event',
    priority: 'Normal',
    created_by_role: 'system',
    created_at: new Date('2026-05-05T00:00:00.000Z').toISOString()
  },
  {
    id: 2,
    title: 'Water Service Interruption',
    content: 'Scheduled maintenance by PrimeWater on Zone 4 from 1PM to 5PM.',
    date: 'May 3, 2026',
    category: 'Alert',
    priority: 'High',
    created_by_role: 'system',
    created_at: new Date('2026-05-03T00:00:00.000Z').toISOString()
  }
];

async function ensureStore() {
  await fs.mkdir(dataDir, { recursive: true });

  try {
    await fs.access(dataFile);
  } catch {
    await fs.writeFile(dataFile, JSON.stringify(DEFAULT_ANNOUNCEMENTS, null, 2), 'utf8');
  }
}

async function readAnnouncements() {
  await ensureStore();
  const raw = await fs.readFile(dataFile, 'utf8');
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeAnnouncements(items) {
  await ensureStore();
  await fs.writeFile(dataFile, JSON.stringify(items, null, 2), 'utf8');
}

router.get('/', authenticateToken, async (req, res) => {
  try {
    const items = await readAnnouncements();
    res.json(items.sort((left, right) => new Date(right.created_at) - new Date(left.created_at)));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/', authenticateToken, requireRole(['captain']), async (req, res) => {
  try {
    const { title, content, category = 'General', priority = 'Normal' } = req.body;

    if (!title || !content) {
      return res.status(400).json({ error: 'Title and content are required' });
    }

    const items = await readAnnouncements();
    const nextId = items.length ? Math.max(...items.map((item) => Number(item.id) || 0)) + 1 : 1;
    const announcement = {
      id: nextId,
      title: String(title).trim(),
      content: String(content).trim(),
      date: new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
      category: String(category || 'General'),
      priority: String(priority || 'Normal'),
      created_by_role: req.user.role,
      created_by_user_id: req.user.user_id,
      created_at: new Date().toISOString()
    };

    items.unshift(announcement);
    await writeAnnouncements(items);

    if (req.io) {
      // Emit announcement to all roles (public broadcast)
      req.io.emit('announcement_published', announcement);
      req.io.emit('system_alert', {
        title: 'New Announcement',
        message: announcement.title,
        type: announcement.priority === 'High' ? 'orange' : 'blue',
        announcement
      });

      // Persist notification for all users
      try {
        const allUsers = await User.findAll({ attributes: ['user_id'] });
        const promises = allUsers.map((u) =>
          createNotification(req.io, u.user_id, `Announcement: ${announcement.title}`,
            announcement.content,
            announcement.priority === 'High' ? 'warning' : 'info',
            'announcement', announcement.id)
        );
        await Promise.allSettled(promises);
      } catch (e) {
        console.warn('Announcement notification persist failed (non-fatal)', e.message);
      }
    }

    res.status(201).json(announcement);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router.delete('/:id', authenticateToken, requireRole(['captain']), async (req, res) => {
  try {
    const items = await readAnnouncements();
    const targetId = String(req.params.id);
    const nextItems = items.filter((item) => String(item.id) !== targetId);

    if (nextItems.length === items.length) {
      return res.status(404).json({ error: 'Announcement not found' });
    }

    await writeAnnouncements(nextItems);

    // Notify every connected client so their list updates without a page reload
    if (req.io) {
      req.io.emit('announcement_deleted', { id: targetId });
    }

    res.json({ message: 'Announcement deleted', id: targetId });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;