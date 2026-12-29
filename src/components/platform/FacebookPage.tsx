import { ImageIcon } from "lucide-react";

/** Facebook's embedded page shows no pictures to visitors who are not signed in, so this links to them instead. */
export default function FacebookPage({url,name}:{url:string;name:string}) {
  return <section className="card p-5">
    <h2 className="text-xl font-bold">Зураг, шинэ мэдээ</h2>
    <p className="mt-2 text-sm muted-text">{name}: зураг, шинэ мэдээг өөрийнх нь Facebook хуудаснаас үзээрэй.</p>
    <a className="btn btn-gradient mt-4" href={url} target="_blank" rel="noopener noreferrer"><ImageIcon size={17}/>Facebook дээр үзэх</a>
  </section>;
}
