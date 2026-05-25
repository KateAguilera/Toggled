-- Add render_data column to store visual template render information
ALTER TABLE generated_content 
ADD COLUMN render_data jsonb NULL;
