import homeBg from "../assets/images/1.jpg";

function Home() {
  return (
    <div className="home">
      <div className="page-bg" style={{ backgroundImage: `url(${homeBg})` }} />
      <h1 className="home__title">Безпека дитини в руках дорослих</h1>
    </div>
  );
}

export default Home;