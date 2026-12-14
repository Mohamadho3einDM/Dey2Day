import { CardsManager } from "@/components/admin/accounting/cards-manager";
import { requirePage } from "@/lib/admin-access";
import {
  cardTotals,
  listSourceCards,
  visibleCardIds,
} from "@/lib/accounting/source-cards";
import { todayIso } from "@/lib/accounting/utils";
import { listUsers } from "@/lib/users";

export const dynamic = "force-dynamic";

export default async function SourceCardsPage() {
  const session = await requirePage("cards");

  const allCards = await listSourceCards();
  const cards = visibleCardIds(allCards, session);
  const withTotals = await Promise.all(
    cards.map(async (card) => ({ ...card, totals: await cardTotals(card.id) })),
  );

  const users = await listUsers().catch(() => []);

  return (
    <div className="mx-auto max-w-6xl">
      <p className="text-[0.65rem] tracking-[0.24em] text-plum/70">ACCOUNTING</p>
      <h1 className="mt-3 text-[1.6rem] leading-tight text-plum-deep">کارت‌های مبدأ</h1>
      <p className="mt-2 text-sm text-ink-soft">
        کارت‌هایی که هزینه از آن‌ها پرداخت می‌شود و دریافت فاکتور به آن‌ها واریز می‌شود؛
        هر کارت یک کاربر مسئول و گردش جداگانه دارد.
      </p>

      <div className="mt-6">
        <CardsManager
          cards={withTotals}
          users={users.map((user) => ({
            id: user.id,
            name: user.name || user.username,
            isActive: user.isActive,
          }))}
          today={todayIso()}
        />
      </div>
    </div>
  );
}
