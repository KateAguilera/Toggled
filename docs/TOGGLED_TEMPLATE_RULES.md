## Toggled Template Rules (Reference)

- Preserve template structure: never add/remove layers or change layout, constraints, visibility, shadows, borders, or corners unless tagged editable.
- Respect layer roles and tags; do not guess. Editable text roles: text-headline, text-subheadline, text-body, text-cta, text-ai-rewrite. Non-editable text: text-fixed, disclaimers, small decorative words.
- Brand color mapping only for semantic colors: template-primary → brand.primary, template-secondary → brand.secondary, template-accent → brand.accent. Do not alter other raw colors unless the layer is tagged editable. Brand-linked text: text-brand-primary/secondary; shapes: brand-primary-fill/secondary-fill/accent-fill. Shapes tagged fixed-style stay unchanged.
- Image roles: image-replaceable (honor style-tag: flat-graphic | pastel-3d | neon | vector | photo | soft-illustration) vs image-fixed. Replaceable images can be uploaded or AI-generated; style and palette must match and decorative backgrounds/icons/shadows stay untouched.
- Text editing: keep alignment, font, weight, bounding box, and size unless specified. You may change text content and color when tagged brand-based; never change font family/weight/size arbitrarily.
- Campaign/creative JSON must keep template_id, layer names/count/order, constraints, visibility, editable flags, style tags, default text, brand-mapped colors, and image replaceable flags. Do not merge or overwrite other templates in creativeTemplates.ts.
- Figma-to-JSON: translate positions/sizes exactly, preserve z-index, structure, and constraints; attach semantic roles from names/tags.
- If uncertain, ask before changing: editable status, brand vs fixed color, image replaceable status, shape brand usage.



