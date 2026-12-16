-- Editable Our Story / Our Store text and FAQ questions

-- CreateTable
CREATE TABLE "PageContent" (
    "slug" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PageContent_pkey" PRIMARY KEY ("slug")
);

-- CreateTable
CREATE TABLE "Faq" (
    "id" TEXT NOT NULL,
    "question" TEXT NOT NULL,
    "answer" TEXT NOT NULL,
    "linkLabel" TEXT NOT NULL DEFAULT '',
    "linkHref" TEXT NOT NULL DEFAULT '',
    "visible" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Faq_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Faq_visible_sortOrder_idx" ON "Faq"("visible", "sortOrder");

-- The questions already on the FAQ page, so nothing changes for visitors until the shop edits them
INSERT INTO "Faq" ("id", "question", "answer", "linkLabel", "linkHref", "sortOrder")
SELECT 'faq' || substr(md5(random()::text || v.sort::text), 1, 22), v.q, v.a, v.label, v.href, v.sort
FROM (VALUES
  (0, 'Is it pure silk?', 'Our pure silk sarees carry the Silk Mark label. You can see the fabric and zari type on each saree page.', '', ''),
  (1, 'Will the colour look the same at home?', 'Phone screens can change a colour a little. Book a video call and we will show you the saree in daylight.', 'Book a video call', '/video-call'),
  (2, 'Can I see a saree before I buy it?', 'Yes. Visit our store in Mylapore, Chennai, or book a free video call and we will show you the sarees live, side by side.', 'Find our store', '/our-store'),
  (3, 'What if I want to exchange it?', 'Ask us within 7 days of delivery. Keep the saree unused, with its tags and Silk Mark label. Stitched or customised sarees cannot be exchanged.', 'Read the exchange rules', '/policies/returns'),
  (4, 'How will it reach me?', 'Every parcel is insured. Delivery is free above ₹5,000, and ₹150 below that. You will get tracking details on WhatsApp once it ships.', 'Read about delivery', '/policies/shipping'),
  (5, 'Can I pay when the saree arrives?', 'Yes, Cash on Delivery is available. We call you to confirm every Cash on Delivery order before we send it.', '', ''),
  (6, 'What if my saree arrives damaged?', 'Please share an unboxing video within 48 hours of delivery and we will arrange a free pickup and a replacement or a full refund.', 'Read the returns policy', '/policies/returns'),
  (7, 'Do you sell more than sarees?', 'Yes. Besides silk sarees we have kurtis, women''s wear, men''s wear and Swamy gifting collections. We are adding them to the website; until then, visit the store or message us on WhatsApp.', '', '')
) AS v(sort, q, a, label, href)
WHERE NOT EXISTS (SELECT 1 FROM "Faq");
