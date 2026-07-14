import assert from "node:assert/strict";
import { studioMinimal } from "@/themes";
import { TOGGLED_TEMPLATE_FALLBACK_IMAGE, toggledFieldsToTemplateProps } from "./toggledPreviewProps";

const missingImageProps = toggledFieldsToTemplateProps(studioMinimal, {
  title: "Fresh set",
  image: "",
  images: [],
});

assert.equal(missingImageProps.image, TOGGLED_TEMPLATE_FALLBACK_IMAGE);
assert.deepEqual(missingImageProps.images, [TOGGLED_TEMPLATE_FALLBACK_IMAGE]);

const imageListProps = toggledFieldsToTemplateProps(studioMinimal, {
  title: "Fresh set",
  images: ["", "https://example.com/nails.jpg", "   "],
});

assert.equal(imageListProps.image, "https://example.com/nails.jpg");
assert.deepEqual(imageListProps.images, ["https://example.com/nails.jpg"]);

const primaryImageProps = toggledFieldsToTemplateProps(studioMinimal, {
  title: "Fresh set",
  image: " https://example.com/hero.jpg ",
  images: ["https://example.com/a.jpg"],
});

assert.equal(primaryImageProps.image, "https://example.com/hero.jpg");
assert.deepEqual(primaryImageProps.images, ["https://example.com/a.jpg"]);

const longCopyProps = toggledFieldsToTemplateProps(studioMinimal, {
  title: "This is a very long booking headline that would otherwise overflow the fixed template frame badly",
  subtitle: "Tuesday afternoon, Wednesday evening, Friday morning, Saturday cancellation list, BIAB refreshes, gel toes, chrome add-ons, and every tiny detail that should not become an unreadable wall on the post",
  eyebrow: "A very very long eyebrow label for a small metadata slot",
  cta: "Message now to secure your appointment this week",
});

assert.equal(longCopyProps.title, "This is a very long booking headline that would...");
assert.ok((longCopyProps.subtitle ?? "").length <= 132);
assert.equal(longCopyProps.eyebrow, "A very very long eyebrow label for a...");
assert.equal(longCopyProps.cta, "Message now to secure...");

const normalizedCopyProps = toggledFieldsToTemplateProps(studioMinimal, {
  title: "  Fresh\n\nBIAB\tset  ",
  subtitle: "   ",
});

assert.equal(normalizedCopyProps.title, "Fresh BIAB set");
assert.equal(normalizedCopyProps.subtitle, undefined);

console.log("toggledPreviewProps tests passed");
