import Logo from "@/components/ui/logo.tsx";

export default function Welcome() {
    return (
        <>
            <div className="h-screen m-auto flex flex-col items-center justify-center">
                <Logo dimensions="w-[50px] h-[50px] m-3" />
                <div className="lg:mt-5 xs:mt-4">
                    <Slogan textColor='Creá' text='tus ejercicios.' />
                    <Slogan textColor='Planificá' text='tus entrenamientos.' />
                </div>
                <div className="flex justify-center mt-12">
                    <a href="/register" className="bg-red text-white-text font-bold text-[20px] py-2 px-4 rounded-lg hover:bg-redHover transition duration-300" >Empezar</a>
                </div>
            </div>
        </>
    );



    function Slogan({ textColor, text }: { textColor: string, text: string }) {
        return (
            <div className="flex items-center justify-center">
                <span className="text-[30px] text-grey-loginGoogleHover hover:text-red transition duration-300 font-bold mx-2 ">{textColor}</span><p className="text-[30px] text-white-text font-normal ">{text}</p>
            </div>
        );
    }
}