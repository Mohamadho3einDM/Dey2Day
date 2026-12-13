import { connection } from "next/server";
import Link from "next/link";

export default async function NoAccessPage() {
  await connection();
  return (
    <div className="mx-auto max-w-lg py-16 text-center">
      <p className="font-display text-4xl italic text-plum/30">No access</p>
      <h1 className="mt-4 text-[1.4rem] text-plum-deep">به این بخش دسترسی ندارید.</h1>
      <p className="mt-2 text-sm leading-7 text-ink-soft">
        برای گرفتن دسترسی با مدیر پنل تماس بگیرید.
      </p>
      <Link href="/admin" className="btn btn-ghost btn-sm mt-6">
        بازگشت به داشبورد
      </Link>
    </div>
  );
}
