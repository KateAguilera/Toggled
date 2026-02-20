-- Insert default static templates for content generation
INSERT INTO static_templates (template_name, template_json, template_image_preview_url) VALUES
('Modern Gradient', 
 '{"style": "modern", "layout": "centered", "background": "gradient", "fonts": {"headline": "bold", "body": "regular"}}',
 NULL),
('Minimalist Clean', 
 '{"style": "minimalist", "layout": "left-aligned", "background": "solid", "fonts": {"headline": "light", "body": "light"}}',
 NULL),
('Vibrant Pop', 
 '{"style": "vibrant", "layout": "dynamic", "background": "colorful", "fonts": {"headline": "bold", "body": "medium"}}',
 NULL),
('Professional Corporate', 
 '{"style": "professional", "layout": "structured", "background": "neutral", "fonts": {"headline": "medium", "body": "regular"}}',
 NULL),
('Playful Fun', 
 '{"style": "playful", "layout": "asymmetric", "background": "colorful", "fonts": {"headline": "rounded", "body": "rounded"}}',
 NULL);
