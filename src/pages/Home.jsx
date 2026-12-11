import homeBg from "../assets/images/2.jpg";

function Home() {
  return (
    <div className="home">
      <div className="page-bg" style={{ backgroundImage: `url(${homeBg})` }} />
      {/* <h1 className="home__title">Відкриваємо світ безпеки разом!</h1> */}
      {/* <h2 className="home__subtitle">Вибирайте розділ, переглядайте та корисуйтесь матеріалами, які ми для вас підготували</h2> */}
    </div>
  );
}

export default Home;