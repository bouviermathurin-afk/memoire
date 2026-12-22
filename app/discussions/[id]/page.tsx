
import { redirect } from "next/navigation";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function OldDiscussionPage({ params }: Props) {
  const { id } = await params;
  redirect(`/discussions/forum/${id}`);
}
