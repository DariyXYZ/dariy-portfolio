import Image from "next/image";
import { say } from "../copy";
import { clients } from "../data";
import type { Lang, Piece } from "../types";

export function PieceCard({ piece, lang }: { piece: Piece; lang: Lang }) {
  return (
    <>
      <Image src={`/jewelry/thumbs/${piece.id}.webp`} alt="" width={480} height={480} draggable={false} />
      <span>
        {say(piece.name, lang)}
        <small>{clients.find((c) => c.id === piece.client)?.name}</small>
      </span>
    </>
  );
}
