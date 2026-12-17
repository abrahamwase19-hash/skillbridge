-- ==============================================================================
-- FindBack Seed Data (Roles, Categories, Sample Campus Records)
-- Note: Passwords for seeded accounts can be reset or created via the backend
-- startup seeder (which uses bcrypt). This SQL script seeds core roles and categories.
-- ==============================================================================

INSERT INTO roles (name, description, permissions)
VALUES
    ('user', 'Regular campus user (student, staff, visitor)', '["report:create","report:read","claim:create","notification:read"]'::jsonb),
    ('moderator', 'Campus lost-and-found desk moderator', '["report:read","report:moderate","match:review","claim:review","recovery:record"]'::jsonb),
    ('admin', 'System administrator with full privileges', '["*"]'::jsonb)
ON CONFLICT (name) DO NOTHING;

INSERT INTO categories (id, parent_id, name, slug, description, icon)
VALUES
    (1, NULL, 'Bags & Backpacks', 'bags-backpacks', 'Backpacks, tote bags, laptop bags, and luggage', 'Briefcase'),
    (2, NULL, 'Electronics', 'electronics', 'Laptops, smartphones, tablets, chargers, and headphones', 'Laptop'),
    (3, NULL, 'IDs & Cards', 'ids-cards', 'Student IDs, bank cards, driver licenses, and access badges', 'CreditCard'),
    (4, NULL, 'Keys & Access', 'keys-access', 'Room keys, car keys, fobs, and keychains', 'Key'),
    (5, NULL, 'Books & Stationery', 'books-stationery', 'Textbooks, notebooks, folders, and calculators', 'BookOpen'),
    (6, NULL, 'Clothing & Wearables', 'clothing-wearables', 'Jackets, hoodies, scarves, hats, and glasses', 'Shirt'),
    (7, NULL, 'Personal Accessories', 'personal-accessories', 'Watches, jewelry, wallets, water bottles, and umbrellas', 'Watch'),
    (8, NULL, 'Other Items', 'other-items', 'Miscellaneous campus items not listed above', 'Package')
ON CONFLICT (slug) DO NOTHING;

SELECT setval(pg_get_serial_sequence('categories', 'id'), COALESCE((SELECT MAX(id) FROM categories), 1), true);
