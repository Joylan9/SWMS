-- Customers now sign in with their email address; the mobile number becomes optional.
ALTER TABLE "User" ADD COLUMN "email" TEXT;
ALTER TABLE "User" ALTER COLUMN "phone" DROP NOT NULL;
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- One-time login codes are now keyed by the address they were sent to (email or phone).
ALTER TABLE "OtpRecord" RENAME COLUMN "phone" TO "identifier";
